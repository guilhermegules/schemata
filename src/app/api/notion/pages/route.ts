import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminUser } from "@/lib/auth-guard";
import { diagramService } from "@/lib/diagram-service";
import { createNotionPage } from "@/lib/notion";

export async function POST(req: Request): Promise<NextResponse> {
  const session = await auth();
  if (!isAdminUser(session?.user?.email)) {
    return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as unknown;
    if (typeof body !== "object" || body === null) {
      return NextResponse.json({ error: "Invalid payload: must be an object" }, { status: 400 });
    }

    const payload = body as { title?: unknown; icon?: unknown };
    if (typeof payload.title !== "string" || payload.title.trim().length === 0) {
      return NextResponse.json(
        { error: "Title is required and must be a non-empty string" },
        { status: 400 }
      );
    }

    const page = await createNotionPage({
      title: payload.title.trim(),
      icon: typeof payload.icon === "string" ? payload.icon : undefined,
    });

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
