import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/notion-credentials", () => ({
  getUserNotionCredentials: vi.fn(),
}));

vi.mock("@/lib/notion", () => ({
  getNotionPageDetail: vi.fn(),
  updateNotionPageContent: vi.fn(),
}));

import { PATCH } from "@/app/api/notion/[pageId]/route";
import { auth } from "@/lib/auth";
import { updateNotionPageContent } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";

describe("PATCH /api/notion/[pageId] auth & credentials", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("test_should_return_401_when_unauthenticated", async () => {
    // Arrange
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const req = new Request("http://localhost:3000/api/notion/page-123", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Updated Title" }),
    });

    // Act
    const res = await PATCH(req, { params: Promise.resolve({ pageId: "page-123" }) });
    const json = (await res.json()) as { error: string };

    // Assert
    expect(res.status).toBe(401);
    expect(json).toEqual({ error: "Unauthorized" });
    expect(updateNotionPageContent).not.toHaveBeenCalled();
  });

  it("test_should_return_500_when_auth_service_throws", async () => {
    // Arrange
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));
    const req = new Request("http://localhost:3000/api/notion/page-123", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Updated Title" }),
    });

    // Act
    const res = await PATCH(req, { params: Promise.resolve({ pageId: "page-123" }) });
    const json = (await res.json()) as { error: string };

    // Assert
    expect(res.status).toBe(500);
    expect(json).toEqual({ error: "Authentication service unavailable" });
    expect(updateNotionPageContent).not.toHaveBeenCalled();
  });

  it("test_should_pass_per_user_credentials_to_update_notion_page_content_when_authenticated", async () => {
    // Arrange
    const userCredentials = { apiKey: "ntn_mock_user_7", databaseId: "db-user-7" };
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "gh-7", name: "User", email: "user@example.com", image: null },
    } as never);
    vi.mocked(getUserNotionCredentials).mockResolvedValueOnce(userCredentials);
    vi.mocked(updateNotionPageContent).mockResolvedValueOnce({
      updatedTitle: "New Title",
      updatedBlockCount: 0,
      markdownUpdated: true,
    });

    const req = new Request("http://localhost:3000/api/notion/page-123", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New Title", markdown: "# Hello" }),
    });

    // Act
    const res = await PATCH(req, { params: Promise.resolve({ pageId: "page-123" }) });
    const json = (await res.json()) as {
      success: boolean;
      updatedTitle: string;
      markdownUpdated: boolean;
    };

    // Assert
    expect(res.status).toBe(200);
    expect(json).toMatchObject({
      success: true,
      updatedTitle: "New Title",
      markdownUpdated: true,
    });
    expect(getUserNotionCredentials).toHaveBeenCalledWith("gh-7");
    expect(updateNotionPageContent).toHaveBeenCalledWith(
      "page-123",
      { title: "New Title", markdown: "# Hello" },
      userCredentials
    );
  });
});
