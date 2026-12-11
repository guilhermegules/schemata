import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAuthorizedSession } from "@/lib/auth-guard";
import { isValidNotionId, upsertNotionEmbedBlock } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";

export async function POST(req: Request, { params }: { params: Promise<{ pageId: string }> }) {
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
    const body = await req.json();
    const { diagramId } = body;

    if (!diagramId) {
      return NextResponse.json({ error: "Missing diagramId" }, { status: 400 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const embedKey = isValidNotionId(pageId) ? pageId : diagramId;
    const embedUrl = `${baseUrl}/embed/${embedKey}`;

    const userCredentials = await getUserNotionCredentials(session?.user?.id);
    const result = await upsertNotionEmbedBlock(pageId, embedUrl, userCredentials ?? undefined);

    return NextResponse.json(
      {
        success: true,
        action: result.action,
        blockId: result.blockId,
        embedUrl,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to sync embed to Notion";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
