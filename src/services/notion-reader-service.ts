import { requestJson } from "@/services/http-client";
import type {
  SaveNotionPageInput,
  SaveNotionPageResponse,
  SyncEmbedResponse,
} from "@/types/notion-reader";
import { parseSaveNotionPageResponse, parseSyncEmbedResponse } from "@/utils/notion-reader-parsers";

export class NotionReaderService {
  private readonly fetchFn?: typeof fetch;

  constructor(fetchFn?: typeof fetch) {
    this.fetchFn = fetchFn;
  }

  async savePage(pageId: string, payload: SaveNotionPageInput): Promise<SaveNotionPageResponse> {
    const raw = await requestJson(`/api/notion/${pageId}`, {
      method: "PATCH",
      body: payload,
      errorMessage: "Failed to save Notion page",
      fetchFn: this.fetchFn,
    });
    return parseSaveNotionPageResponse(raw);
  }

  async syncEmbed(pageId: string, diagramId: string): Promise<SyncEmbedResponse> {
    const raw = await requestJson(`/api/notion/${pageId}/sync-embed`, {
      method: "POST",
      body: { diagramId },
      errorMessage: "Failed to sync embed block",
      fetchFn: this.fetchFn,
    });
    return parseSyncEmbedResponse(raw);
  }
}

export const notionReaderService = new NotionReaderService();
