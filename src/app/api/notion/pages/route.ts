import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { diagramService } from "@/lib/diagram-service";
import { createNotionPage } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import { isRecord } from "@/utils/type-guards";

export async function POST(req: Request): Promise<NextResponse> {
  const authResult = await requireApiSession();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { session } = authResult;

  try {
    const [body, userCredentials]: [unknown, Awaited<ReturnType<typeof getUserNotionCredentials>>] =
      await Promise.all([req.json(), getUserNotionCredentials(session?.user?.id)]);
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Invalid payload: must be an object" }, { status: 400 });
    }

    if (typeof body.title !== "string" || body.title.trim().length === 0) {
      return NextResponse.json(
        { error: "Title is required and must be a non-empty string" },
        { status: 400 }
      );
    }

    const page = await createNotionPage(
      {
        title: body.title.trim(),
        icon: typeof body.icon === "string" ? body.icon : undefined,
      },
      userCredentials ?? undefined
    );

    const diagram = await diagramService.create({
      title: `${page.title} Architecture`,
      notionPageId: page.id,
      elements: [],
      appState: {},
    });

    try {
      revalidatePath("/");
    } catch {
      // Non-request test runtime lacks Next.js incremental cache context
    }

    return NextResponse.json(
      {
        page: {
          ...page,
          diagramId: diagram.id,
          diagramTitle: diagram.title,
        },
        diagramId: diagram.id,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create Notion page";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
