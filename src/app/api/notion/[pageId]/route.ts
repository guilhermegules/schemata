import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAuthorizedSession } from "@/lib/auth-guard";
import { diagramService } from "@/lib/diagram-service";
import { getNotionPageDetail, updateNotionPageContent } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import type { NotionUpdateBlockItem, NotionUpdatePagePayload } from "@/types/notion";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ pageId: string }> }
): Promise<NextResponse> {
  const { pageId } = await params;

  try {
    let session = null;
    try {
      session = await auth();
    } catch {
      session = null;
    }

    const userCredentials = await getUserNotionCredentials(session?.user?.id);
    const pageDetail = await getNotionPageDetail(pageId, userCredentials ?? undefined);
    const linkedDiagram = await diagramService.getByNotionPageId(pageId);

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
  let session = null;
  try {
    session = await auth();
  } catch {
    return NextResponse.json({ error: "Authentication service unavailable" }, { status: 500 });
  }

  if (!isAuthorizedSession(session)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { pageId } = await params;

  try {
    const body = (await req.json()) as unknown;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request payload: must be an object" },
        { status: 400 }
      );
    }

    const payload = body as {
      title?: unknown;
      markdown?: unknown;
      blocks?: unknown;
    };

    if (payload.title !== undefined && typeof payload.title !== "string") {
      return NextResponse.json({ error: "Invalid title: must be a string" }, { status: 400 });
    }

    if (payload.markdown !== undefined && typeof payload.markdown !== "string") {
      return NextResponse.json({ error: "Invalid markdown: must be a string" }, { status: 400 });
    }

    if (payload.blocks !== undefined && !Array.isArray(payload.blocks)) {
      return NextResponse.json({ error: "Invalid blocks: must be an array" }, { status: 400 });
    }

    const validatedPayload: NotionUpdatePagePayload = {
      ...(typeof payload.title === "string" ? { title: payload.title } : {}),
      ...(typeof payload.markdown === "string" ? { markdown: payload.markdown } : {}),
      ...(Array.isArray(payload.blocks)
        ? { blocks: payload.blocks as NotionUpdateBlockItem[] }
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
