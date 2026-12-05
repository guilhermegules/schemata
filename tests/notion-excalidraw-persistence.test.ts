import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockRetrievePage = vi.fn();
const mockUpdatePage = vi.fn();
const mockListBlocks = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue(null),
  isAdminUser: vi.fn().mockReturnValue(true),
}));

vi.mock("@notionhq/client", () => {
  return {
    Client: vi.fn().mockImplementation(() => ({
      pages: {
        retrieve: mockRetrievePage,
        update: mockUpdatePage,
      },
      blocks: {
        children: {
          list: mockListBlocks,
        },
      },
    })),
  };
});

import { PATCH, POST } from "@/app/api/diagrams/[id]/route";
import { diagramService } from "@/lib/diagram-service";
import { getNotionPageDetail, saveNotionExcalidrawData } from "@/lib/notion";
import { toNormalizedZoom } from "@/types/diagram";

describe("Notion Excalidraw Data Persistence", () => {
  const originalApiKey = process.env.NOTION_API_KEY;
  const originalToken = process.env.NOTION_TOKEN;
  const originalAdminEmail = process.env.ADMIN_EMAIL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NOTION_API_KEY = "ntn_live_test_token";
    delete process.env.NOTION_TOKEN;
    delete process.env.ADMIN_EMAIL;
  });

  afterEach(() => {
    process.env.NOTION_API_KEY = originalApiKey;
    process.env.NOTION_TOKEN = originalToken;
    process.env.ADMIN_EMAIL = originalAdminEmail;
  });

  it("test_should_chunk_and_persist_excalidraw_scene_excluding_deleted_elements", async () => {
    // Arrange
    const pageId = "11111111222233334444555555555555";
    const largeText = "A".repeat(2600);
    const activeElement = {
      id: "rect-1",
      type: "rectangle",
      text: largeText,
      isDeleted: false,
    } as unknown as ExcalidrawElement;
    const deletedElement = {
      id: "rect-deleted",
      type: "rectangle",
      isDeleted: true,
    } as unknown as ExcalidrawElement;
    mockUpdatePage.mockResolvedValue({ id: pageId });

    // Act
    const saved = await saveNotionExcalidrawData(pageId, {
      elements: [activeElement, deletedElement],
      appState: {
        viewBackgroundColor: "#ffffff",
        gridSize: 20,
        zoom: { value: toNormalizedZoom(1) },
        scrollX: 10,
        scrollY: 20,
      },
    });

    // Assert
    expect(saved).toBe(true);
    expect(mockUpdatePage).toHaveBeenCalledTimes(1);
    const callArg = mockUpdatePage.mock.calls[0][0];
    expect(callArg.page_id).toBe("11111111-2222-3333-4444-555555555555");

    const richText = callArg.properties["Excalidraw Data"].rich_text as Array<{
      type: string;
      text: { content: string };
    }>;
    expect(richText.length).toBeGreaterThan(1);
    for (const chunk of richText) {
      expect(chunk.text.content.length).toBeLessThanOrEqual(2000);
    }

    const reconstructed = JSON.parse(richText.map((c) => c.text.content).join(""));
    expect(reconstructed.elements).toHaveLength(1);
    expect(reconstructed.elements[0].id).toBe("rect-1");
    expect(reconstructed.appState.scrollX).toBe(10);
  });

  it("test_should_reconstruct_chunked_excalidraw_data_when_loading_page_detail", async () => {
    // Arrange
    const pageId = "11111111-2222-3333-4444-555555555555";
    const serialized = JSON.stringify({
      elements: [{ id: "node-1", type: "rectangle", x: 100, y: 200 }],
      appState: { viewBackgroundColor: "#f8f9fa", gridSize: null, scrollX: 0, scrollY: 0 },
    });
    const midpoint = Math.floor(serialized.length / 2);

    mockRetrievePage.mockResolvedValue({
      id: pageId,
      url: "https://notion.so/11111111222233334444555555555555",
      last_edited_time: "2026-12-04T21:40:00.000Z",
      icon: { type: "emoji", emoji: "📐" },
      properties: {
        Title: { type: "title", title: [{ plain_text: "Distributed Cache" }] },
        "Excalidraw Data": {
          type: "rich_text",
          rich_text: [
            { plain_text: serialized.slice(0, midpoint) },
            { plain_text: serialized.slice(midpoint) },
          ],
        },
      },
    });
    mockListBlocks.mockResolvedValue({ results: [] });

    // Act
    const detail = await getNotionPageDetail(pageId);

    // Assert
    expect(detail.excalidrawData).toBeDefined();
    expect(detail.excalidrawData?.elements).toHaveLength(1);
    expect(detail.excalidrawData?.elements[0].id).toBe("node-1");
    expect(detail.excalidrawData?.appState?.viewBackgroundColor).toBe("#f8f9fa");
  });

  it("test_should_persist_excalidraw_data_to_notion_on_diagram_patch_and_post", async () => {
    // Arrange
    const notionPageId = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
    const diagram = await diagramService.create({
      title: "Event Bus Architecture",
      notionPageId,
    });
    mockUpdatePage.mockResolvedValue({ id: notionPageId });

    const req = new Request(`http://localhost:3000/api/diagrams/${diagram.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notionPageId,
        elements: [{ id: "box-1", type: "rectangle" }],
        appState: { viewBackgroundColor: "#ffffff" },
      }),
    });

    // Act
    const res = await PATCH(req, { params: Promise.resolve({ id: diagram.id }) });

    // Assert
    expect(res.status).toBe(200);
    expect(mockUpdatePage).toHaveBeenCalledTimes(1);
    expect(mockUpdatePage.mock.calls[0][0].page_id).toBe(notionPageId);

    // Act: simulate sendBeacon POST after server restart (unknown in-memory diagram id)
    const beaconReq = new Request("http://localhost:3000/api/diagrams/missing-after-restart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notionPageId,
        elements: [{ id: "box-2", type: "ellipse" }],
        appState: { viewBackgroundColor: "#ffffff" },
      }),
    });
    const beaconRes = await POST(beaconReq, {
      params: Promise.resolve({ id: "missing-after-restart" }),
    });

    // Assert
    expect(beaconRes.status).toBe(200);
    expect(mockUpdatePage).toHaveBeenCalledTimes(2);
  });

  it("test_should_distinguish_empty_excalidraw_property_from_missing_property", async () => {
    // Arrange
    const pageId = "22222222-3333-4444-5555-666666666666";
    mockListBlocks.mockResolvedValue({ results: [] });
    mockRetrievePage
      .mockResolvedValueOnce({
        id: pageId,
        properties: {
          Title: { type: "title", title: [{ plain_text: "Empty Canvas" }] },
          "Excalidraw Data": { type: "rich_text", rich_text: [] },
        },
      })
      .mockResolvedValueOnce({
        id: pageId,
        properties: {
          Title: { type: "title", title: [{ plain_text: "No Column Page" }] },
        },
      });

    // Act
    const emptyDetail = await getNotionPageDetail(pageId);
    const missingDetail = await getNotionPageDetail(pageId);

    // Assert
    expect(emptyDetail.excalidrawData).toEqual({ elements: [] });
    expect(missingDetail.excalidrawData).toBeUndefined();
  });
});
