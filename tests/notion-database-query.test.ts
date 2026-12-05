import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockRetrieveDatabase = vi.fn();
const mockQueryDataSource = vi.fn();
const mockCreatePage = vi.fn();
const mockRequest = vi.fn();
const mockSearch = vi.fn();

vi.mock("@notionhq/client", () => {
  return {
    Client: vi.fn().mockImplementation(() => ({
      databases: {
        retrieve: mockRetrieveDatabase,
      },
      dataSources: {
        query: mockQueryDataSource,
      },
      pages: {
        create: mockCreatePage,
      },
      request: mockRequest,
      search: mockSearch,
    })),
  };
});

import { createNotionPage, listNotionDatabasePages } from "@/lib/notion";

describe("Notion Database Data Source API (2026-03-11)", () => {
  const originalApiKey = process.env.NOTION_API_KEY;
  const originalToken = process.env.NOTION_TOKEN;
  const originalDbId = process.env.NOTION_DATABASE_ID;
  const originalParentPageId = process.env.NOTION_PARENT_PAGE_ID;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NOTION_API_KEY = "ntn_live_test_token";
    delete process.env.NOTION_TOKEN;
    process.env.NOTION_DATABASE_ID = "42d20184f9e581ddaf89ca1c7ad7cf05";
    delete process.env.NOTION_PARENT_PAGE_ID;
  });

  afterEach(() => {
    process.env.NOTION_API_KEY = originalApiKey;
    process.env.NOTION_TOKEN = originalToken;
    process.env.NOTION_DATABASE_ID = originalDbId;
    process.env.NOTION_PARENT_PAGE_ID = originalParentPageId;
  });

  it("test_should_query_database_via_data_source_instead_of_removed_databases_query_endpoint", async () => {
    // Arrange
    const dataSourceId = "42d20184-f9e5-8197-b417-000b3a62afb2";
    mockRetrieveDatabase.mockResolvedValue({
      id: "42d20184-f9e5-81dd-af89-ca1c7ad7cf05",
      data_sources: [{ id: dataSourceId, name: "System Design Preps" }],
    });
    mockQueryDataSource.mockResolvedValue({
      results: [
        {
          id: "11111111-2222-3333-4444-555555555555",
          url: "https://notion.so/11111111222233334444555555555555",
          last_edited_time: "2026-12-04T21:00:00.000Z",
          icon: { type: "emoji", emoji: "📐" },
          properties: {
            Title: {
              type: "title",
              title: [{ plain_text: "URL Shortener" }],
            },
          },
        },
      ],
    });

    // Act
    const pages = await listNotionDatabasePages();

    // Assert
    expect(mockRequest).not.toHaveBeenCalled();
    expect(mockRetrieveDatabase).toHaveBeenCalledWith({
      database_id: "42d20184-f9e5-81dd-af89-ca1c7ad7cf05",
    });
    expect(mockQueryDataSource).toHaveBeenCalledWith({
      data_source_id: dataSourceId,
      page_size: 50,
      result_type: "page",
    });
    expect(pages).toEqual([
      {
        id: "11111111-2222-3333-4444-555555555555",
        title: "URL Shortener",
        icon: "📐",
        lastEditedTime: "2026-12-04T21:00:00.000Z",
        url: "https://notion.so/11111111222233334444555555555555",
      },
    ]);
  });

  it("test_should_create_page_under_database_data_source_id", async () => {
    // Arrange
    const dataSourceId = "42d20184-f9e5-8197-b417-000b3a62afb2";
    mockRetrieveDatabase.mockResolvedValue({
      id: "42d20184-f9e5-81dd-af89-ca1c7ad7cf05",
      data_sources: [{ id: dataSourceId, name: "System Design Preps" }],
    });
    mockCreatePage.mockResolvedValue({
      id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      url: "https://notion.so/aaaaaaaabbbbccccddddeeeeeeeeeeee",
      last_edited_time: "2026-12-04T21:10:00.000Z",
      icon: { type: "emoji", emoji: "🏗️" },
      properties: {
        Title: {
          type: "title",
          title: [{ plain_text: "Rate Limiter" }],
        },
      },
    });

    // Act
    const created = await createNotionPage({ title: "Rate Limiter", icon: "🏗️" });

    // Assert
    expect(mockCreatePage).toHaveBeenCalledWith({
      parent: { type: "data_source_id", data_source_id: dataSourceId },
      icon: { type: "emoji", emoji: "🏗️" },
      properties: {
        title: {
          title: [{ type: "text", text: { content: "Rate Limiter" } }],
        },
      },
    });
    expect(created.title).toBe("Rate Limiter");
  });
});
