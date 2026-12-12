import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { isValidNotionId, upsertNotionEmbedBlock } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";

export async function POST(req: Request, { params }: { params: Promise<{ pageId: string }> }) {
  const authResult = await requireApiSession();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { session } = authResult;

  try {
    const [{ pageId }, body] = await Promise.all([params, req.json()]);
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
