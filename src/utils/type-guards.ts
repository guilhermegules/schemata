import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { FileReference } from "@/types/diagram";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function isExcalidrawElement(value: unknown): value is ExcalidrawElement {
  return isRecord(value) && typeof value.id === "string" && typeof value.type === "string";
}

export function parseFileRefs(value: unknown): Record<string, FileReference> {
  if (!isRecord(value)) {
    return {};
  }
  const refs: Record<string, FileReference> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (
      isRecord(entry) &&
      typeof entry.fileId === "string" &&
      typeof entry.gcsPath === "string" &&
      typeof entry.mimeType === "string" &&
      typeof entry.sizeBytes === "number" &&
      typeof entry.createdAt === "string"
    ) {
      refs[key] = {
        fileId: entry.fileId,
        gcsPath: entry.gcsPath,
        mimeType: entry.mimeType,
        sizeBytes: entry.sizeBytes,
        createdAt: entry.createdAt,
      };
    }
  }
  return refs;
}
