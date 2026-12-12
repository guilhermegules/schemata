import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { requestJson } from "@/services/http-client";
import type { AppStatePersisted } from "@/types/diagram";

export interface SaveDiagramPayload {
  notionPageId?: string;
  elements: readonly ExcalidrawElement[];
  appState: AppStatePersisted;
}

export async function saveDiagramRequest(
  diagramId: string,
  payload: SaveDiagramPayload,
  fetchFn?: typeof fetch
): Promise<void> {
  await requestJson(`/api/diagrams/${diagramId}`, {
    method: "PATCH",
    body: payload,
    errorMessage: "Failed to save diagram",
    fetchFn,
  });
}
