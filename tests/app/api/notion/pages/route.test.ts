import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/notion-credentials", () => ({
  getUserNotionCredentials: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/lib/notion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/notion")>();
  return {
    ...actual,
    createNotionPage: vi.fn(actual.createNotionPage),
  };
});

import { POST } from "@/app/api/notion/pages/route";
import { auth } from "@/lib/auth";
import { createNotionPage } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";

describe("POST /api/notion/pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUserNotionCredentials).mockResolvedValue(null);
  });

  it("test_should_reject_unauthorized_user_with_401", async () => {
    // Arrange
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test Architecture" }),
    });

    // Act
    const response = await POST(request);
    const body = (await response.json()) as { error: string };

    // Assert
    expect(response.status).toBe(401);
    expect(body).toEqual({ error: "Unauthorized" });
  });

  it("test_should_return_500_when_auth_service_throws", async () => {
    // Arrange
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test Architecture" }),
    });

    // Act
    const response = await POST(request);
    const body = (await response.json()) as { error: string };

    // Assert
    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Authentication service unavailable" });
  });

  it("test_should_reject_empty_or_missing_title_with_400", async () => {
    // Arrange
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "gh-1", email: "user@example.com" },
    } as never);
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   " }),
    });

    // Act
    const response = await POST(request);
    const body = (await response.json()) as { error: string };

    // Assert
    expect(response.status).toBe(400);
    expect(body.error).toContain("Title is required");
  });

  it("test_should_create_page_and_linked_diagram_for_authenticated_user", async () => {
    // Arrange
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "gh-1", email: "user@example.com" },
    } as never);
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Distributed Cache Spec", icon: "⚡" }),
    });

    // Act
    const response = await POST(request);
    const data = (await response.json()) as {
      page: { id: string; title: string; icon: string };
      diagramId: string;
    };

    // Assert
    expect(response.status).toBe(201);
    expect(data.page.title).toBe("Distributed Cache Spec");
    expect(data.page.icon).toBe("⚡");
    expect(data.diagramId).toBeDefined();
  });

  it("test_should_thread_user_notion_credentials_to_create_notion_page", async () => {
    // Arrange
    const userCredentials = { apiKey: "ntn_mock_user_42", databaseId: "db-user-42" };
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "gh-42", email: "user42@example.com" },
    } as never);
    vi.mocked(getUserNotionCredentials).mockResolvedValueOnce(userCredentials);
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "User Scoped Spec", icon: "🔐" }),
    });

    // Act
    const response = await POST(request);

    // Assert
    expect(response.status).toBe(201);
    expect(getUserNotionCredentials).toHaveBeenCalledWith("gh-42");
    expect(createNotionPage).toHaveBeenCalledWith(
      { title: "User Scoped Spec", icon: "🔐" },
      userCredentials
    );
  });
});
