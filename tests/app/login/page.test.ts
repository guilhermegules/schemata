import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockRedirect, mockAuth } = vi.hoisted(() => ({
  mockRedirect: vi.fn((url: string): never => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  mockAuth: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mockRedirect,
}));

vi.mock("@/lib/auth", async () => {
  const guard = await vi.importActual<typeof import("@/lib/auth-guard")>("@/lib/auth-guard");
  return {
    ...guard,
    auth: mockAuth,
  };
});

import LoginPage from "@/app/login/page";
import { LoginView } from "@/components/LoginView";

describe("LoginPage", () => {
  const savedEnv: Record<string, string | undefined> = {};
  const envKeys = [
    "AUTH_SECRET",
    "NEXTAUTH_SECRET",
    "AUTH_GITHUB_ID",
    "AUTH_GITHUB_SECRET",
    "ADMIN_EMAIL",
  ] as const;

  beforeEach(() => {
    vi.clearAllMocks();
    for (const key of envKeys) {
      savedEnv[key] = process.env[key];
    }
    process.env.AUTH_SECRET = "test-secret";
    process.env.AUTH_GITHUB_ID = "test-github-id";
    process.env.AUTH_GITHUB_SECRET = "test-github-secret";
    delete process.env.NEXTAUTH_SECRET;
    delete process.env.ADMIN_EMAIL;
  });

  afterEach(() => {
    for (const key of envKeys) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
  });

  it("renders LoginView with Configuration error when auth env vars are missing", async () => {
    delete process.env.AUTH_SECRET;

    const element = await LoginPage({
      searchParams: Promise.resolve({ callbackUrl: "/workspace/abc" }),
    });

    expect(element.type).toBe(LoginView);
    expect(element.props).toMatchObject({
      callbackUrl: "/workspace/abc",
      error: "Configuration",
    });
    expect(mockAuth).not.toHaveBeenCalled();
  });

  it("renders LoginView with Configuration error when auth() throws", async () => {
    mockAuth.mockRejectedValueOnce(new Error("MissingSecret"));

    const element = await LoginPage({
      searchParams: Promise.resolve({ callbackUrl: "/workspace/abc" }),
    });

    expect(element.type).toBe(LoginView);
    expect(element.props).toMatchObject({
      callbackUrl: "/workspace/abc",
      error: "Configuration",
    });
  });

  it("redirects to sanitized callbackUrl when session is already authorized", async () => {
    mockAuth.mockResolvedValueOnce({
      user: { id: "user-1", name: "Octocat", email: "octocat@github.com" },
    });

    await expect(
      LoginPage({
        searchParams: Promise.resolve({ callbackUrl: "/workspace/123" }),
      })
    ).rejects.toThrow("NEXT_REDIRECT:/workspace/123");

    expect(mockRedirect).toHaveBeenCalledWith("/workspace/123");
  });

  it("sanitizes unsafe callbackUrl values to root path", async () => {
    mockAuth.mockResolvedValueOnce(null);

    const element = await LoginPage({
      searchParams: Promise.resolve({ callbackUrl: "//evil.com" }),
    });

    expect(element.type).toBe(LoginView);
    expect(element.props).toMatchObject({
      callbackUrl: "/",
      loggedOut: false,
    });
  });

  it("passes loggedOut as true when loggedOut query param is '1'", async () => {
    mockAuth.mockResolvedValueOnce(null);

    const element = await LoginPage({
      searchParams: Promise.resolve({ loggedOut: "1" }),
    });

    expect(element.type).toBe(LoginView);
    expect(element.props).toMatchObject({
      callbackUrl: "/",
      loggedOut: true,
    });
  });
});
