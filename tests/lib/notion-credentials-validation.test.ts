import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockUsersMe,
  mockRetrieveDatabase,
  mockQueryDataSource,
  mockCreatePage,
  mockSearch,
  mockClientCtor,
} = vi.hoisted(() => {
  const usersMe = vi.fn();
  const retrieveDatabase = vi.fn();
  const queryDataSource = vi.fn();
  const createPage = vi.fn();
  const search = vi.fn();
  const clientCtor = vi.fn().mockImplementation(() => ({
    users: {
      me: usersMe,
    },
    databases: {
      retrieve: retrieveDatabase,
    },
    dataSources: {
      query: queryDataSource,
    },
    pages: {
      create: createPage,
    },
    search,
  }));

  return {
    mockUsersMe: usersMe,
    mockRetrieveDatabase: retrieveDatabase,
    mockQueryDataSource: queryDataSource,
    mockCreatePage: createPage,
    mockSearch: search,
    mockClientCtor: clientCtor,
  };
});

vi.mock("@notionhq/client", () => {
  return {
    Client: mockClientCtor,
  };
});

import {
  createNotionPage,
  listNotionDatabasePages,
  validateNotionCredentials,
} from "@/lib/notion";

describe("validateNotionCredentials & BYOK isolation", () => {
  const originalApiKey = process.env.NOTION_API_KEY;
  const originalDbId = process.env.NOTION_DATABASE_ID;
  const originalParentPageId = process.env.NOTION_PARENT_PAGE_ID;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NOTION_API_KEY = "ntn_server_default_key";
    process.env.NOTION_DATABASE_ID = "42d20184f9e581ddaf89ca1c7ad7cf05";
    delete process.env.NOTION_PARENT_PAGE_ID;
  });

  afterEach(() => {
    process.env.NOTION_API_KEY = originalApiKey;
    process.env.NOTION_DATABASE_ID = originalDbId;
    process.env.NOTION_PARENT_PAGE_ID = originalParentPageId;
  });

  it("test_should_reject_empty_api_key", async () => {
    // Arrange
    const credentials = { apiKey: "   " };

    // Act
    const result = await validateNotionCredentials(credentials);

    // Assert
    expect(result).toEqual({
      valid: false,
      error: "Notion API token is required.",
    });
    expect(mockClientCtor).not.toHaveBeenCalled();
  });

  it("test_should_reject_invalid_database_id_even_with_mock_api_key", async () => {
    // Arrange
    const credentials = {
      apiKey: "ntn_mock_demo_token",
      databaseId: "not-a-valid-uuid",
    };

    // Act
    const result = await validateNotionCredentials(credentials);

    // Assert
    expect(result).toEqual({
      valid: false,
      error: "Notion Database ID must be a valid 32-character Notion UUID.",
    });
    expect(mockClientCtor).not.toHaveBeenCalled();
  });

  it("test_should_accept_mock_api_key_with_empty_or_valid_database_id_without_calling_notion_api", async () => {
    // Arrange
    const withoutDb = { apiKey: "ntn_mock_demo_token" };
    const withValidDb = {
      apiKey: "ntn_mock_demo_token",
      databaseId: "42d20184-f9e5-81dd-af89-ca1c7ad7cf05",
    };

    // Act
    const resWithoutDb = await validateNotionCredentials(withoutDb);
    const resWithValidDb = await validateNotionCredentials(withValidDb);

    // Assert
    expect(resWithoutDb).toEqual({ valid: true });
    expect(resWithValidDb).toEqual({ valid: true });
    expect(mockClientCtor).not.toHaveBeenCalled();
    expect(mockUsersMe).not.toHaveBeenCalled();
    expect(mockRetrieveDatabase).not.toHaveBeenCalled();
  });

  it("test_should_validate_live_credentials_via_users_me_and_resolve_data_source", async () => {
    // Arrange
    mockUsersMe.mockResolvedValue({ id: "bot-user-1" });
    mockRetrieveDatabase.mockResolvedValue({
      id: "42d20184-f9e5-81dd-af89-ca1c7ad7cf05",
      data_sources: [{ id: "42d20184-f9e5-8197-b417-000b3a62afb2" }],
    });

    // Act
    const result = await validateNotionCredentials({
      apiKey: "ntn_live_user_token",
      databaseId: "42d20184f9e581ddaf89ca1c7ad7cf05",
    });

    // Assert
    expect(result).toEqual({ valid: true });
    expect(mockClientCtor).toHaveBeenCalledWith({
      auth: "ntn_live_user_token",
      notionVersion: "2026-03-11",
    });
    expect(mockUsersMe).toHaveBeenCalledWith({});
    expect(mockRetrieveDatabase).toHaveBeenCalledWith({
      database_id: "42d20184-f9e5-81dd-af89-ca1c7ad7cf05",
    });
  });

  it("test_should_propagate_notion_api_error_as_invalid_result", async () => {
    // Arrange
    mockUsersMe.mockRejectedValue(new Error("API token is invalid."));

    // Act
    const result = await validateNotionCredentials({
      apiKey: "ntn_live_bad_token",
    });

    // Assert
    expect(result).toEqual({
      valid: false,
      error: "API token is invalid.",
    });
  });

  it("test_should_enforce_strict_byok_isolation_and_never_fallback_to_env_database_id", async () => {
    // Arrange
    process.env.NOTION_DATABASE_ID = "42d20184f9e581ddaf89ca1c7ad7cf05";
    mockSearch.mockResolvedValue({
      results: [
        {
          id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
          url: "https://notion.so/aaaaaaaabbbbccccddddeeeeeeeeeeee",
          last_edited_time: "2026-12-11T10:00:00.000Z",
          icon: { type: "emoji", emoji: "📘" },
          properties: {
            Title: {
              type: "title",
              title: [{ plain_text: "User Personal Note" }],
            },
          },
        },
      ],
    });

    // Act
    const pages = await listNotionDatabasePages({ apiKey: "ntn_user_live" });
    const created = await createNotionPage(
      { title: "Isolated Note" },
      { apiKey: "ntn_user_live" }
    );

    // Assert
    expect(mockClientCtor).toHaveBeenCalledWith({
      auth: "ntn_user_live",
      notionVersion: "2026-03-11",
    });
    expect(mockRetrieveDatabase).not.toHaveBeenCalled();
    expect(mockQueryDataSource).not.toHaveBeenCalled();
    expect(mockCreatePage).not.toHaveBeenCalled();
    expect(mockSearch).toHaveBeenCalledWith({
      filter: { value: "page", property: "object" },
      page_size: 50,
    });
    expect(pages).toEqual([
      {
        id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        title: "User Personal Note",
        icon: "📘",
        lastEditedTime: "2026-12-11T10:00:00.000Z",
        url: "https://notion.so/aaaaaaaabbbbccccddddeeeeeeeeeeee",
      },
    ]);
    expect(created.title).toBe("Isolated Note");
  });
});
