import { NextResponse } from "next/server";
import { getOptionalApiSession, requireApiSession } from "@/lib/api-auth";
import { diagramService } from "@/lib/diagram-service";
import { getNotionPageDetail, updateNotionPageContent } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import type { NotionUpdateBlockItem, NotionUpdatePagePayload } from "@/types/notion";
import { isRecord } from "@/utils/type-guards";

function isNotionUpdateBlockItem(value: unknown): value is NotionUpdateBlockItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.type === "string" &&
    typeof value.content === "string"
  );
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ pageId: string }> }
): Promise<NextResponse> {
  const [{ pageId }, session] = await Promise.all([params, getOptionalApiSession()]);

  try {
    const userCredentials = await getUserNotionCredentials(session?.user?.id);
    const [pageDetail, linkedDiagram] = await Promise.all([
      getNotionPageDetail(pageId, userCredentials ?? undefined),
      diagramService.getByNotionPageId(pageId),
    ]);

    return NextResponse.json(
      {
        ...pageDetail,
        linkedDiagramId: linkedDiagram?.id,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch Notion page";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ pageId: string }> }
): Promise<NextResponse> {
  const authResult = await requireApiSession();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { session } = authResult;

  try {
    const [{ pageId }, body]: [{ pageId: string }, unknown] = await Promise.all([
      params,
      req.json(),
    ]);
    if (!isRecord(body)) {
      return NextResponse.json(
        { error: "Invalid request payload: must be an object" },
        { status: 400 }
      );
    }

    if (body.title !== undefined && typeof body.title !== "string") {
      return NextResponse.json({ error: "Invalid title: must be a string" }, { status: 400 });
    }

    if (body.markdown !== undefined && typeof body.markdown !== "string") {
      return NextResponse.json({ error: "Invalid markdown: must be a string" }, { status: 400 });
    }

    if (body.blocks !== undefined && !Array.isArray(body.blocks)) {
      return NextResponse.json({ error: "Invalid blocks: must be an array" }, { status: 400 });
    }

    const validatedPayload: NotionUpdatePagePayload = {
      ...(typeof body.title === "string" ? { title: body.title } : {}),
      ...(typeof body.markdown === "string" ? { markdown: body.markdown } : {}),
      ...(Array.isArray(body.blocks)
        ? { blocks: body.blocks.filter(isNotionUpdateBlockItem) }
        : {}),
    };

    const userCredentials = await getUserNotionCredentials(session?.user?.id);
    const result = await updateNotionPageContent(
      pageId,
      validatedPayload,
      userCredentials ?? undefined
    );

    if (result.updatedTitle !== undefined) {
      const linkedDiagram = await diagramService.getByNotionPageId(pageId);
      if (linkedDiagram) {
        await diagramService.update(linkedDiagram.id, {
          title: `${result.updatedTitle} Architecture`,
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        ...result,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("Failed to update Notion page:", err);
    const message = err instanceof Error ? err.message : "Failed to update Notion page";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
