import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

import { GET, PUT } from "@/app/api/dashboard/settings/route";
import { auth } from "@/lib/auth";
import { resetDashboardSettings } from "@/lib/dashboard-settings";

describe("/api/dashboard/settings", () => {
  const originalAdminEmail = process.env.ADMIN_EMAIL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ADMIN_EMAIL = "admin@example.com";
    resetDashboardSettings();
  });

  afterEach(() => {
    process.env.ADMIN_EMAIL = originalAdminEmail;
  });

  it("test_should_return_dashboard_settings_on_get", async () => {
    const response = await GET();
    const body = (await response.json()) as { visiblePageIds: string[] | null };

    expect(response.status).toBe(200);
    expect(body.visiblePageIds).toBeNull();
  });

  it("test_should_reject_unauthorized_user_on_put_with_401", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);

    const request = new Request("http://localhost:3000/api/dashboard/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visiblePageIds: ["page-1"] }),
    });

    const response = await PUT(request);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(401);
    expect(body.error).toContain("Unauthorized");
  });

  it("test_should_reject_non_object_payload_on_put_with_400", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { email: "admin@example.com" },
    } as never);

    const request = new Request("http://localhost:3000/api/dashboard/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(null),
    });

    const response = await PUT(request);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(body.error).toBe("Invalid payload: must be an object");
  });

  it("test_should_reject_invalid_visible_page_ids_on_put_with_400", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { email: "admin@example.com" },
    } as never);

    const request = new Request("http://localhost:3000/api/dashboard/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visiblePageIds: "page-1" }),
    });

    const response = await PUT(request);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(body.error).toBe("visiblePageIds must be an array of strings or null");
  });

  it("test_should_update_settings_for_authorized_admin_on_put", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { email: "admin@example.com" },
    } as never);

    const request = new Request("http://localhost:3000/api/dashboard/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visiblePageIds: ["p1", "p2"] }),
    });

    const response = await PUT(request);
    const body = (await response.json()) as { visiblePageIds: string[] };

    expect(response.status).toBe(200);
    expect(body.visiblePageIds).toEqual(["p1", "p2"]);
  });
});
