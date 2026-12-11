import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockPagesRetrieve,
  mockPagesUpdate,
  mockPagesRetrieveMarkdown,
  mockPagesUpdateMarkdown,
  mockBlocksChildrenList,
  mockBlocksChildrenAppend,
  mockBlocksUpdate,
} = vi.hoisted(() => ({
  mockPagesRetrieve: vi.fn(),
  mockPagesUpdate: vi.fn(),
  mockPagesRetrieveMarkdown: vi.fn(),
  mockPagesUpdateMarkdown: vi.fn(),
  mockBlocksChildrenList: vi.fn(),
  mockBlocksChildrenAppend: vi.fn(),
  mockBlocksUpdate: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({
    user: { id: "gh-1", name: "User", email: "user@example.com", image: null },
  }),
}));

vi.mock("@notionhq/client", () => ({
  Client: vi.fn().mockImplementation(() => ({
    pages: {
      retrieve: mockPagesRetrieve,
      update: mockPagesUpdate,
      retrieveMarkdown: mockPagesRetrieveMarkdown,
      updateMarkdown: mockPagesUpdateMarkdown,
    },
    blocks: {
      update: mockBlocksUpdate,
      children: {
        list: mockBlocksChildrenList,
        append: mockBlocksChildrenAppend,
      },
    },
  })),
}));

import { PATCH } from "@/app/api/notion/[pageId]/route";
import { createNotionPage, getNotionPageDetail, updateNotionPageContent } from "@/lib/notion";

describe("Notion Markdown API v2 Service & PATCH Route", () => {
  const originalApiKey = process.env.NOTION_API_KEY;
  const originalDbId = process.env.NOTION_DATABASE_ID;
  const originalParentPageId = process.env.NOTION_PARENT_PAGE_ID;

  const validPageId = "12345678123412341234123456789abc";
  const normalizedPageId = "12345678-1234-1234-1234-123456789abc";

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NOTION_API_KEY = "ntn_live_test_token";
    delete process.env.NOTION_DATABASE_ID;
    delete process.env.NOTION_PARENT_PAGE_ID;

    mockPagesRetrieve.mockResolvedValue({
      id: normalizedPageId,
      url: `https://notion.so/${normalizedPageId}`,
      last_edited_time: "2026-03-11T10:00:00.000Z",
      icon: { type: "emoji", emoji: "📘" },
      properties: {
        Name: {
          type: "title",
          title: [{ plain_text: "Live Architecture Note" }],
        },
      },
    });
    mockBlocksChildrenList.mockResolvedValue({ results: [] });
  });

  afterEach(() => {
    process.env.NOTION_API_KEY = originalApiKey;
    process.env.NOTION_DATABASE_ID = originalDbId;
    process.env.NOTION_PARENT_PAGE_ID = originalParentPageId;
  });

  it("test_should_retrieve_markdown_v2_and_truncation_metadata_for_live_notion_page", async () => {
    mockPagesRetrieveMarkdown.mockResolvedValue({
      markdown: "# Live Note",
      truncated: true,
      unknown_block_ids: ["blk-unknown"],
    });

    const detail = await getNotionPageDetail(validPageId);

    expect(mockPagesRetrieveMarkdown).toHaveBeenCalledWith({
      page_id: normalizedPageId,
      markdown_version: "v2",
    });
    expect(detail.markdown).toBe("# Live Note");
    expect(detail.markdownTruncated).toBe(true);
    expect(detail.unknownBlockIds).toEqual(["blk-unknown"]);
  });

  it("test_should_fallback_to_blocks_to_markdown_when_retrieve_markdown_fails", async () => {
    mockPagesRetrieveMarkdown.mockRejectedValue(new Error("API unavailable"));
    mockBlocksChildrenList.mockResolvedValue({
      results: [
        {
          id: "blk-1",
          type: "heading_1",
          has_children: false,
          heading_1: {
            rich_text: [{ plain_text: "Fallback Title" }],
          },
        },
      ],
    });

    const detail = await getNotionPageDetail(validPageId);

    expect(detail.markdown).toBe("# Fallback Title");
    expect(detail.markdownTruncated).toBeUndefined();
    expect(detail.unknownBlockIds).toBeUndefined();
  });

  it("test_should_preserve_embeds_and_use_safe_sync_replace_content_on_markdown_update", async () => {
    mockPagesRetrieveMarkdown.mockResolvedValue({
      markdown: '# Old\n\n<embed url="https://schemata.app/embed/diag-1" />',
    });
    mockPagesUpdateMarkdown.mockResolvedValue({
      truncated: false,
      unknown_block_ids: [],
      warnings: [{ code: "info", message: "Preserved child page" }],
    });

    const result = await updateNotionPageContent(validPageId, {
      markdown: "# Updated Note",
    });

    expect(mockPagesUpdateMarkdown).toHaveBeenCalledWith({
      page_id: normalizedPageId,
      markdown_version: "v2",
      type: "replace_content",
      replace_content: {
        new_str: '# Updated Note\n\n<embed url="https://schemata.app/embed/diag-1" />',
        allow_deleting_content: false,
      },
    });
    expect(result.markdownUpdated).toBe(true);
    expect(result.warnings).toEqual([{ code: "info", message: "Preserved child page" }]);
  });

  it("test_should_persist_markdown_and_title_via_patch_route_and_sync_mock_store", async () => {
    process.env.NOTION_API_KEY = "ntn_mock_test";
    const created = await createNotionPage({ title: "Initial ADR", icon: "📝" });
    const req = new Request(`http://localhost/api/notion/${created.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "ADR v2",
        markdown: "# ADR v2\n\n- [x] Shipped",
      }),
    });

    const res = await PATCH(req, {
      params: Promise.resolve({ pageId: created.id }),
    });
    const json = await res.json();
    const detailAfter = await getNotionPageDetail(created.id);

    expect(res.status).toBe(200);
    expect(json).toMatchObject({
      success: true,
      updatedTitle: "ADR v2",
      markdownUpdated: true,
    });
    expect(detailAfter.markdown).toBe("# ADR v2\n\n- [x] Shipped");
  });

  it("test_should_return_500_from_patch_route_when_notion_update_markdown_throws", async () => {
    mockPagesRetrieveMarkdown.mockResolvedValue({ markdown: "# Existing" });
    mockPagesUpdateMarkdown.mockRejectedValue(new Error("Notion rate limited"));
    const req = new Request(`http://localhost/api/notion/${validPageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markdown: "# Trigger error" }),
    });

    const res = await PATCH(req, {
      params: Promise.resolve({ pageId: validPageId }),
    });
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json).toEqual({ error: "Notion rate limited" });
  });

  it("test_should_continue_updating_other_blocks_when_one_block_update_fails", async () => {
    mockBlocksUpdate
      .mockResolvedValueOnce({ id: "blk-1" })
      .mockRejectedValueOnce(new Error("Block conflict"))
      .mockResolvedValueOnce({ id: "blk-3" });
    mockBlocksChildrenAppend.mockResolvedValueOnce({ results: [{ id: "blk-new-1" }] });
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await updateNotionPageContent(validPageId, {
      blocks: [
        { id: "blk-1", type: "paragraph", content: "First" },
        { id: "blk-2", type: "paragraph", content: "Fails" },
        { id: "blk-3", type: "heading_2", content: "Third" },
        { id: "new-1", type: "paragraph", content: "Appended" },
      ],
    });

    warnSpy.mockRestore();
    expect(mockBlocksUpdate).toHaveBeenCalledTimes(3);
    expect(mockBlocksChildrenAppend).toHaveBeenCalledTimes(1);
    expect(result.updatedBlockCount).toBe(3);
  });
});
