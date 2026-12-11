import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

import { PUT as putDashboardSettings } from "@/app/api/dashboard/settings/route";
import { POST as postDiagram } from "@/app/api/diagrams/route";
import { POST as postUpload } from "@/app/api/upload/route";
import { auth } from "@/lib/auth";
import { getSafeCallbackUrl } from "@/lib/auth-guard";

describe("Unified Mutation API Auth Guards & Callback Hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("test_should_reject_backslash_protocol_relative_callback_urls", () => {
    expect(getSafeCallbackUrl("/\\evil.com")).toBe("/");
  });

  it("test_should_return_401_for_unauthenticated_post_diagrams", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const req = new Request("http://localhost/api/diagrams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test", notionPageId: "page-1" }),
    });

    const res = await postDiagram(req);

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Unauthorized" });
  });

  it("test_should_return_500_when_auth_throws_on_post_diagrams", async () => {
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));
    const req = new Request("http://localhost/api/diagrams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test", notionPageId: "page-1" }),
    });

    const res = await postDiagram(req);

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Authentication service unavailable" });
  });

  it("test_should_return_401_for_unauthenticated_post_upload", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const req = new Request("http://localhost/api/upload", { method: "POST" });

    const res = await postUpload(req);

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Unauthorized" });
  });

  it("test_should_return_500_when_auth_throws_on_post_upload", async () => {
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));
    const req = new Request("http://localhost/api/upload", { method: "POST" });

    const res = await postUpload(req);

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Authentication service unavailable" });
  });

  it("test_should_return_500_when_auth_throws_on_put_dashboard_settings", async () => {
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));
    const req = new Request("http://localhost/api/dashboard/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visiblePageIds: null }),
    });

    const res = await putDashboardSettings(req);

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Authentication service unavailable" });
  });
});
