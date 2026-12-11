import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAuthorizedSession } from "@/lib/auth-guard";
import { diagramService } from "@/lib/diagram-service";
import { saveNotionExcalidrawData } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import type { DiagramUpdateInput } from "@/types/diagram";

interface DiagramSavePayload extends DiagramUpdateInput {
  notionPageId?: string;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const diagram = await diagramService.getById(id);

  if (!diagram) {
    return NextResponse.json({ error: "Diagram not found" }, { status: 404 });
  }

  return NextResponse.json(diagram, { status: 200 });
}

async function handleDiagramSave(req: Request, params: Promise<{ id: string }>) {
  let session = null;
  try {
    session = await auth();
  } catch {
    return NextResponse.json({ error: "Authentication service unavailable" }, { status: 500 });
  }

  if (!isAuthorizedSession(session)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const body = (await req.json()) as DiagramSavePayload;
    let updated = await diagramService.update(id, body);

    if (!updated && body.notionPageId) {
      const existingByPage = await diagramService.getByNotionPageId(body.notionPageId);
      if (existingByPage) {
        updated = await diagramService.update(existingByPage.id, body);
      } else {
        updated = await diagramService.create({
          title: body.title || "Architecture Diagram",
          notionPageId: body.notionPageId,
          elements: body.elements,
          appState: body.appState,
        });
      }
    }

    if (!updated) {
      return NextResponse.json({ error: "Diagram not found" }, { status: 404 });
    }

    if (body.elements !== undefined || body.appState !== undefined) {
      const userCredentials = await getUserNotionCredentials(session?.user?.id);
      await saveNotionExcalidrawData(
        updated.notionPageId,
        {
          elements: updated.elements,
          appState: updated.appState,
        },
        userCredentials ?? undefined
      );
    }

    return NextResponse.json(updated, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update diagram";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleDiagramSave(req, params);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleDiagramSave(req, params);
}
