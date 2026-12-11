import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/notion-credentials", () => ({
  getUserNotionCredentials: vi.fn(),
}));

import { auth } from "@/lib/auth";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import { getOptionalRouteSession, requireNotionRouteSession } from "@/lib/route-session";

describe("route-session helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("test_should_return_unauthenticated_optional_session_when_auth_throws", async () => {
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));
    vi.mocked(getUserNotionCredentials).mockResolvedValueOnce(null);

    const result = await getOptionalRouteSession();

    expect(result).toEqual({
      session: null,
      user: null,
      isAuthenticated: false,
      userCredentials: null,
    });
  });

  it("test_should_return_authenticated_optional_session_with_credentials", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "gh-1", name: "Alice", email: "alice@example.com", image: null },
    } as never);
    vi.mocked(getUserNotionCredentials).mockResolvedValueOnce({ apiKey: "ntn_live_123" });

    const result = await getOptionalRouteSession();

    expect(result.isAuthenticated).toBe(true);
    expect(result.user).toEqual({
      id: "gh-1",
      name: "Alice",
      email: "alice@example.com",
      image: null,
    });
    expect(result.userCredentials).toEqual({ apiKey: "ntn_live_123" });
  });

  it("test_should_redirect_to_configuration_error_when_auth_throws_in_required_session", async () => {
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));

    await expect(requireNotionRouteSession("/workspace/abc")).rejects.toThrow(
      "NEXT_REDIRECT:/login?error=Configuration&callbackUrl=%2Fworkspace%2Fabc"
    );
  });

  it("test_should_redirect_to_login_when_unauthenticated_in_required_session", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);

    await expect(requireNotionRouteSession("/")).rejects.toThrow(
      "NEXT_REDIRECT:/login?callbackUrl=%2F"
    );
  });

  it("test_should_redirect_to_setup_notion_when_credentials_missing", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "gh-1", name: "Alice", email: "alice@example.com", image: null },
    } as never);
    vi.mocked(getUserNotionCredentials).mockResolvedValueOnce(null);

    await expect(requireNotionRouteSession("/workspace/abc")).rejects.toThrow(
      "NEXT_REDIRECT:/setup/notion?callbackUrl=%2Fworkspace%2Fabc"
    );
  });

  it("test_should_return_user_and_credentials_when_authenticated_and_configured", async () => {
    vi.mocked(auth).mockResolvedValueOnce({
      user: { id: "gh-1", name: "Alice", email: "alice@example.com", image: null },
    } as never);
    vi.mocked(getUserNotionCredentials).mockResolvedValueOnce({
      apiKey: "ntn_live_123",
      databaseId: "db-1",
    });

    const result = await requireNotionRouteSession("/");

    expect(result).toEqual({
      user: { id: "gh-1", name: "Alice", email: "alice@example.com", image: null },
      userCredentials: { apiKey: "ntn_live_123", databaseId: "db-1" },
    });
  });
});
