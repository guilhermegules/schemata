import { describe, expect, it, vi } from "vitest";
import { NotionReaderService } from "@/services/notion-reader-service";

describe("NotionReaderService", () => {
  it("test_should_patch_notion_page_and_parse_typed_response", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          markdownTruncated: true,
          unknownBlockIds: ["blk-1", "blk-2"],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    const service = new NotionReaderService(mockFetch);

    const result = await service.savePage("page-123", {
      title: "Updated Spec",
      markdown: "# Updated",
    });

    expect(mockFetch).toHaveBeenCalledWith("/api/notion/page-123", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Updated Spec", markdown: "# Updated" }),
    });
    expect(result).toEqual({
      markdownTruncated: true,
      unknownBlockIds: ["blk-1", "blk-2"],
    });
  });

  it("test_should_ignore_malformed_fields_in_save_page_response", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          markdownTruncated: "yes",
          unknownBlockIds: [123, null],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    const service = new NotionReaderService(mockFetch);

    const result = await service.savePage("page-123", { title: "Title" });

    expect(result).toEqual({});
  });

  it("test_should_throw_when_save_page_response_is_not_ok", async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ error: "Server error" }), { status: 500 }));
    const service = new NotionReaderService(mockFetch);

    await expect(service.savePage("page-123", { markdown: "# Fail" })).rejects.toThrow(
      "Failed to save Notion page"
    );
  });

  it("test_should_post_sync_embed_and_parse_valid_action", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ success: true, action: "updated" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const service = new NotionReaderService(mockFetch);

    const result = await service.syncEmbed("page-123", "diag-42");

    expect(mockFetch).toHaveBeenCalledWith("/api/notion/page-123/sync-embed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ diagramId: "diag-42" }),
    });
    expect(result).toEqual({ action: "updated" });
  });

  it("test_should_omit_unknown_sync_embed_action_values", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ action: "unexpected" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const service = new NotionReaderService(mockFetch);

    const result = await service.syncEmbed("page-123", "diag-42");

    expect(result).toEqual({});
  });

  it("test_should_throw_when_sync_embed_response_is_not_ok", async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ error: "Bad gateway" }), { status: 502 }));
    const service = new NotionReaderService(mockFetch);

    await expect(service.syncEmbed("page-123", "diag-42")).rejects.toThrow(
      "Failed to sync embed block"
    );
  });

  it("test_should_not_bind_service_instance_as_this_when_calling_fetch", async () => {
    const strictWindowFetch: typeof fetch = function (this: unknown) {
      if (this !== undefined && this !== globalThis) {
        throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
      }
      return Promise.resolve(
        new Response(JSON.stringify({ markdownTruncated: false }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );
    };
    const service = new NotionReaderService(strictWindowFetch);

    const result = await service.savePage("page-123", { markdown: "# Synced" });

    expect(result).toEqual({ markdownTruncated: false });
  });
});
