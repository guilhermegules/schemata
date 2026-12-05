import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createNotionPage } from "@/lib/notion";

describe("Notion Page Creation", () => {
  const originalApiKey = process.env.NOTION_API_KEY;
  const originalToken = process.env.NOTION_TOKEN;
  const originalDbId = process.env.NOTION_DATABASE_ID;
  const originalParentPageId = process.env.NOTION_PARENT_PAGE_ID;

  beforeEach(() => {
    delete process.env.NOTION_API_KEY;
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

  it("test_should_create_fallback_mock_page_when_no_credentials", async () => {
    // Arrange
    const title = "Event-Driven Payment Flow";
    const icon = "💳";

    // Act
    const created = await createNotionPage({ title, icon });

    // Assert
    expect(created.id.startsWith("mock-page-")).toBe(true);
    expect(created.title).toBe(title);
    expect(created.icon).toBe(icon);
    expect(created.url).toContain(created.id);
    expect(created.lastEditedTime).toBeDefined();
  });

  it("test_should_apply_default_title_and_icon_when_omitted", async () => {
    // Arrange
    const input = { title: "   " };

    // Act
    const created = await createNotionPage(input);

    // Assert
    expect(created.title).toBe("Untitled Architecture Note");
    expect(created.icon).toBe("📄");
  });
});
