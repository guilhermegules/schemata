import type {
  SaveNotionPageInput,
  SaveNotionPageResponse,
  SyncEmbedResponse,
} from "@/types/notion-reader";
import { parseSaveNotionPageResponse, parseSyncEmbedResponse } from "@/utils/notion-reader-parsers";

const defaultFetch: typeof fetch = (...args) => globalThis.fetch(...args);

export class NotionReaderService {
  private readonly fetchFn: typeof fetch;

  constructor(fetchFn: typeof fetch = defaultFetch) {
    this.fetchFn = fetchFn;
  }

  async savePage(pageId: string, payload: SaveNotionPageInput): Promise<SaveNotionPageResponse> {
    const fetchFn = this.fetchFn;
    const res = await fetchFn(`/api/notion/${pageId}`, {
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
    const fetchFn = this.fetchFn;
    const res = await fetchFn(`/api/notion/${pageId}/sync-embed`, {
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
