import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

import { POST } from "@/app/api/notion/pages/route";
import { auth } from "@/lib/auth";

describe("POST /api/notion/pages", () => {
  const originalAdminEmail = process.env.ADMIN_EMAIL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ADMIN_EMAIL = "admin@example.com";
  });

  afterEach(() => {
    process.env.ADMIN_EMAIL = originalAdminEmail;
  });

  it("test_should_reject_unauthorized_user_with_401", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test Architecture" }),
    });

    const response = await POST(request);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(401);
    expect(body.error).toContain("Admin access required");
  });

  it("test_should_reject_empty_or_missing_title_with_400", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { email: "admin@example.com" },
    } as never);
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   " }),
    });

    const response = await POST(request);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(body.error).toContain("Title is required");
  });

  it("test_should_create_page_and_linked_diagram_for_authorized_admin", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { email: "admin@example.com" },
    } as never);
    const request = new Request("http://localhost:3000/api/notion/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Distributed Cache Spec", icon: "⚡" }),
    });

    const response = await POST(request);
    const data = (await response.json()) as {
      page: { id: string; title: string; icon: string };
      diagramId: string;
    };

    expect(response.status).toBe(201);
    expect(data.page.title).toBe("Distributed Cache Spec");
    expect(data.page.icon).toBe("⚡");
    expect(data.diagramId).toBeDefined();
  });
});
