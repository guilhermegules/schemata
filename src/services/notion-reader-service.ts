import type {
  SaveNotionPageInput,
  SaveNotionPageResponse,
  SyncEmbedResponse,
} from "@/types/notion-reader";
import type { SyncEmbedAction } from "@/types/notion-reader-status";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isSyncEmbedAction(value: unknown): value is SyncEmbedAction {
  return value === "updated" || value === "appended";
}

function parseSaveNotionPageResponse(raw: unknown): SaveNotionPageResponse {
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

function parseSyncEmbedResponse(raw: unknown): SyncEmbedResponse {
  if (!isRecord(raw)) {
    return {};
  }

  return {
    ...(isSyncEmbedAction(raw.action) ? { action: raw.action } : {}),
  };
}

export class NotionReaderService {
  private readonly fetchFn: typeof fetch;

  constructor(fetchFn: typeof fetch = fetch) {
    this.fetchFn = fetchFn;
  }

  async savePage(pageId: string, payload: SaveNotionPageInput): Promise<SaveNotionPageResponse> {
    const res = await this.fetchFn(`/api/notion/${pageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error("Failed to save Notion page");
    }

    const raw: unknown = await res.json();
    return parseSaveNotionPageResponse(raw);
  }

  async syncEmbed(pageId: string, diagramId: string): Promise<SyncEmbedResponse> {
    const res = await this.fetchFn(`/api/notion/${pageId}/sync-embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ diagramId }),
    });

    if (!res.ok) {
      throw new Error("Failed to sync embed block");
    }

    const raw: unknown = await res.json();
    return parseSyncEmbedResponse(raw);
  }
}

export const notionReaderService = new NotionReaderService();
