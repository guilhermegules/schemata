import type { SaveNotionPageResponse, SyncEmbedResponse } from "@/types/notion-reader";
import type { SyncEmbedAction } from "@/types/notion-reader-status";
import { isRecord, isStringArray } from "@/utils/type-guards";

export function isSyncEmbedAction(value: unknown): value is SyncEmbedAction {
  return value === "updated" || value === "appended";
}

export function parseSaveNotionPageResponse(raw: unknown): SaveNotionPageResponse {
  if (!isRecord(raw)) {
    return {};
  }

  return {
    ...(typeof raw.markdownTruncated === "boolean"
      ? { markdownTruncated: raw.markdownTruncated }
      : {}),
    ...(isStringArray(raw.unknownBlockIds) ? { unknownBlockIds: raw.unknownBlockIds } : {}),
  };
}

export function parseSyncEmbedResponse(raw: unknown): SyncEmbedResponse {
  if (!isRecord(raw)) {
    return {};
  }

  return {
    ...(isSyncEmbedAction(raw.action) ? { action: raw.action } : {}),
  };
}
