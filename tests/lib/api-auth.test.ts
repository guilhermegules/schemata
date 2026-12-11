import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

import { getOptionalApiSession, requireApiSession, requireApiUserId } from "@/lib/api-auth";
import { auth } from "@/lib/auth";

describe("api-auth helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("test_should_return_null_from_getOptionalApiSession_when_auth_throws", async () => {
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));

    expect(await getOptionalApiSession()).toBeNull();
  });

  it("test_should_return_500_from_requireApiSession_when_auth_throws", async () => {
    vi.mocked(auth).mockRejectedValueOnce(new Error("MissingSecret"));

    const result = await requireApiSession();

    expect(result.errorResponse?.status).toBe(500);
    expect(await result.errorResponse?.json()).toEqual({
      error: "Authentication service unavailable",
    });
  });

  it("test_should_return_401_from_requireApiSession_when_unauthenticated", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);

    const result = await requireApiSession();

    expect(result.errorResponse?.status).toBe(401);
    expect(await result.errorResponse?.json()).toEqual({ error: "Unauthorized" });
  });

  it("test_should_return_session_from_requireApiSession_when_authenticated", async () => {
    const session = { user: { id: "gh-1", email: "user@example.com" } };
    vi.mocked(auth).mockResolvedValueOnce(session as never);

    const result = await requireApiSession();

    expect(result.errorResponse).toBeUndefined();
    expect(result.session).toEqual(session);
  });

  it("test_should_return_401_from_requireApiUserId_when_user_id_missing", async () => {
    vi.mocked(auth).mockResolvedValueOnce({ user: { email: "user@example.com" } } as never);

    const result = await requireApiUserId();

    expect(result.errorResponse?.status).toBe(401);
  });

  it("test_should_return_userId_from_requireApiUserId_when_present", async () => {
    vi.mocked(auth).mockResolvedValueOnce({ user: { id: "gh-42" } } as never);

    const result = await requireApiUserId();

    expect(result.errorResponse).toBeUndefined();
    expect(result.userId).toBe("gh-42");
  });
});
