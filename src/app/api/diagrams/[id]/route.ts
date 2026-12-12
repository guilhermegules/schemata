import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { diagramService } from "@/lib/diagram-service";
import { saveNotionExcalidrawData } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import { sanitizeAppState } from "@/lib/sanitizer";
import type { DiagramUpdateInput } from "@/types/diagram";
import { isExcalidrawElement, isRecord, parseFileRefs } from "@/utils/type-guards";

interface DiagramSavePayload extends DiagramUpdateInput {
  notionPageId?: string;
}

function parseDiagramSavePayload(raw: unknown): DiagramSavePayload {
  if (!isRecord(raw)) {
    return {};
  }
  return {
    ...(typeof raw.title === "string" ? { title: raw.title } : {}),
    ...(typeof raw.notionPageId === "string" ? { notionPageId: raw.notionPageId } : {}),
    ...(Array.isArray(raw.elements) ? { elements: raw.elements.filter(isExcalidrawElement) } : {}),
    ...(raw.appState !== undefined ? { appState: sanitizeAppState(raw.appState) } : {}),
    ...(isRecord(raw.fileRefs) ? { fileRefs: parseFileRefs(raw.fileRefs) } : {}),
  };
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
  const authResult = await requireApiSession();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }
  const { session } = authResult;

  try {
    const [{ id }, rawBody]: [{ id: string }, unknown] = await Promise.all([params, req.json()]);
    const body = parseDiagramSavePayload(rawBody);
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
