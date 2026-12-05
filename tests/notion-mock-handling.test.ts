import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createNotionPage,
  getNotionPageDetail,
  isValidNotionId,
  updateNotionPageContent,
  upsertNotionEmbedBlock,
} from "@/lib/notion";

describe("Notion Mock ID Handling & Validation", () => {
  const originalApiKey = process.env.NOTION_API_KEY;
  const originalToken = process.env.NOTION_TOKEN;
  const originalDbId = process.env.NOTION_DATABASE_ID;
  const originalParentPageId = process.env.NOTION_PARENT_PAGE_ID;

  beforeEach(() => {
    process.env.NOTION_API_KEY = "ntn_mock_api_key_test_value";
    delete process.env.NOTION_TOKEN;
    delete process.env.NOTION_DATABASE_ID;
    delete process.env.NOTION_PARENT_PAGE_ID;
  });

  afterEach(() => {
    process.env.NOTION_API_KEY = originalApiKey;
    process.env.NOTION_TOKEN = originalToken;
    process.env.NOTION_DATABASE_ID = originalDbId;
    process.env.NOTION_PARENT_PAGE_ID = originalParentPageId;
  });

  it("test_should_validate_proper_notion_uuid_formats_and_reject_mock_ids", () => {
    // Arrange
    const validHex32 = "12345678123412341234123456789abc";
    const validUuidWithDashes = "12345678-1234-1234-1234-123456789abc";
    const mockId = "mock-page-1";
    const emptyId = "";
    const invalidId = "not-a-uuid";

    // Act & Assert
    expect(isValidNotionId(validHex32)).toBe(true);
    expect(isValidNotionId(validUuidWithDashes)).toBe(true);
    expect(isValidNotionId(mockId)).toBe(false);
    expect(isValidNotionId(emptyId)).toBe(false);
    expect(isValidNotionId(invalidId)).toBe(false);
  });

  it("test_should_retrieve_mock_page_detail_without_notion_api_calls_when_using_mock_id", async () => {
    // Arrange
    process.env.NOTION_API_KEY = "ntn_secret_fake";
    const mockId = "mock-page-1";

    // Act
    const detail = await getNotionPageDetail(mockId);

    // Assert
    expect(detail).toBeDefined();
    expect(detail.page.id).toBe(mockId);
    expect(detail.page.title).toBe("Platform Core Architecture");
    expect(Array.isArray(detail.blocks)).toBe(true);
  });

  it("test_should_store_and_retrieve_custom_mock_page_created_by_createNotionPage", async () => {
    // Arrange
    const customTitle = "Custom Mock Page";
    const customIcon = "🧪";

    // Act
    const created = await createNotionPage({ title: customTitle, icon: customIcon });
    const detail = await getNotionPageDetail(created.id);

    // Assert
    expect(created.id.startsWith("mock-page-")).toBe(true);
    expect(detail.page.title).toBe(customTitle);
    expect(detail.page.icon).toBe(customIcon);
    expect(detail.blocks).toHaveLength(1);
    expect(detail.blocks[0].type).toBe("paragraph");
    expect(detail.blocks[0].content).toBe("Start writing your architecture notes here...");
  });

  it("test_should_safely_handle_embed_upsert_and_content_update_for_mock_pages", async () => {
    // Arrange
    const created = await createNotionPage({ title: "Initial Mock Page", icon: "📝" });

    // Act
    const embedResult = await upsertNotionEmbedBlock(
      created.id,
      "http://localhost:3000/embed/diagram-1"
    );
    const updateResult = await updateNotionPageContent(created.id, {
      title: "Updated Mock Title",
      blocks: [{ id: "new-1", type: "paragraph", content: "New note" }],
    });
    const updatedDetail = await getNotionPageDetail(created.id);

    // Assert
    expect(embedResult).toEqual({ action: "appended", blockId: "mock-embed-block-id" });
    expect(updateResult.updatedTitle).toBe("Updated Mock Title");
    expect(updatedDetail.page.title).toBe("Updated Mock Title");
    expect(updatedDetail.blocks.some((b) => b.content === "New note")).toBe(true);
  });
});
