import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockSearch } = vi.hoisted(() => ({
  mockSearch: vi.fn(),
}));

vi.mock("@notionhq/client", () => ({
  Client: vi.fn().mockImplementation(() => ({
    search: mockSearch,
  })),
}));

import { listNotionDatabasePages } from "@/lib/notion";

describe("Notion Excalidraw Data column flag", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("test_should_set_hasExcalidrawData_based_on_excalidraw_data_column_value", async () => {
    mockSearch.mockResolvedValueOnce({
      results: [
        {
          id: "page-with-diagram",
          last_edited_time: "2026-06-01T10:00:00.000Z",
          properties: {
            Name: { type: "title", title: [{ plain_text: "With Diagram" }] },
            "Excalidraw Data": {
              type: "rich_text",
              rich_text: [{ plain_text: JSON.stringify({ elements: [{ id: "el-1" }] }) }],
            },
          },
        },
        {
          id: "page-empty-elements",
          last_edited_time: "2026-06-01T10:00:00.000Z",
          properties: {
            Name: { type: "title", title: [{ plain_text: "Empty Elements" }] },
            "Excalidraw Data": {
              type: "rich_text",
              rich_text: [{ plain_text: JSON.stringify({ elements: [] }) }],
            },
          },
        },
        {
          id: "page-deleted-elements",
          last_edited_time: "2026-06-01T10:00:00.000Z",
          properties: {
            Name: { type: "title", title: [{ plain_text: "Deleted Elements" }] },
            "Excalidraw Data": {
              type: "rich_text",
              rich_text: [
                { plain_text: JSON.stringify({ elements: [{ id: "el-1", isDeleted: true }] }) },
              ],
            },
          },
        },
        {
          id: "page-no-column",
          last_edited_time: "2026-06-01T10:00:00.000Z",
          properties: {
            Name: { type: "title", title: [{ plain_text: "No Column" }] },
          },
        },
      ],
    });

    const pages = await listNotionDatabasePages({ apiKey: "ntn_live_user" });

    expect(pages.map((p) => ({ id: p.id, hasExcalidrawData: p.hasExcalidrawData }))).toEqual([
      { id: "page-with-diagram", hasExcalidrawData: true },
      { id: "page-empty-elements", hasExcalidrawData: false },
      { id: "page-deleted-elements", hasExcalidrawData: false },
      { id: "page-no-column", hasExcalidrawData: false },
    ]);
  });
});
