import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getSafeCallbackUrl,
  isAdminUser,
  isAuthConfigured,
  isAuthorizedSession,
  toSessionUser,
} from "@/lib/auth-guard";

describe("Admin Whitelist Authorization Guard", () => {
  const originalAdmin = process.env.ADMIN_EMAIL;

  beforeEach(() => {
    process.env.ADMIN_EMAIL = "architect@example.com";
  });

  afterEach(() => {
    process.env.ADMIN_EMAIL = originalAdmin;
  });

  it("should approve matching admin email address case-insensitively", () => {
    // Arrange
    const email = "ARCHITECT@example.com";

    // Act
    const allowed = isAdminUser(email);

    // Assert
    expect(allowed).toBe(true);
  });

  it("should deny unauthorized email address", () => {
    // Arrange
    const strangerEmail = "intruder@malicious.org";

    // Act
    const allowed = isAdminUser(strangerEmail);

    // Assert
    expect(allowed).toBe(false);
  });

  it("should deny null or undefined email", () => {
    // Act & Assert
    expect(isAdminUser(null)).toBe(false);
    expect(isAdminUser(undefined)).toBe(false);
  });
});

describe("isAuthorizedSession", () => {
  it("should return true when session has a user", () => {
    // Arrange
    const session = {
      user: {
        id: "user-1",
        name: "Octocat",
        email: "octocat@github.com",
        image: "https://avatars.githubusercontent.com/u/1",
      },
    };

    // Act
    const authorized = isAuthorizedSession(session);

    // Assert
    expect(authorized).toBe(true);
  });

  it("should return false when session is null, undefined, or has no user", () => {
    // Act & Assert
    expect(isAuthorizedSession(null)).toBe(false);
    expect(isAuthorizedSession(undefined)).toBe(false);
    expect(isAuthorizedSession({})).toBe(false);
    expect(isAuthorizedSession({ user: null })).toBe(false);
  });
});

describe("toSessionUser", () => {
  it("should return the session user when present", () => {
    // Arrange
    const user = {
      id: "user-42",
      name: "Ada Lovelace",
      email: "ada@example.com",
      image: "https://avatars.githubusercontent.com/u/42",
    };

    // Act
    const result = toSessionUser({ user });

    // Assert
    expect(result).toEqual(user);
  });

  it("should return null when session or session.user is missing", () => {
    // Act & Assert
    expect(toSessionUser(null)).toBeNull();
    expect(toSessionUser(undefined)).toBeNull();
    expect(toSessionUser({})).toBeNull();
    expect(toSessionUser({ user: null })).toBeNull();
  });
});

describe("isAuthConfigured", () => {
  const originalEnv = {
    AUTH_SECRET: process.env.AUTH_SECRET,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    AUTH_GITHUB_ID: process.env.AUTH_GITHUB_ID,
    AUTH_GITHUB_SECRET: process.env.AUTH_GITHUB_SECRET,
  };

  beforeEach(() => {
    delete process.env.AUTH_SECRET;
    delete process.env.NEXTAUTH_SECRET;
    delete process.env.AUTH_GITHUB_ID;
    delete process.env.AUTH_GITHUB_SECRET;
  });

  afterEach(() => {
    if (originalEnv.AUTH_SECRET !== undefined) {
      process.env.AUTH_SECRET = originalEnv.AUTH_SECRET;
    } else {
      delete process.env.AUTH_SECRET;
    }
    if (originalEnv.NEXTAUTH_SECRET !== undefined) {
      process.env.NEXTAUTH_SECRET = originalEnv.NEXTAUTH_SECRET;
    } else {
      delete process.env.NEXTAUTH_SECRET;
    }
    if (originalEnv.AUTH_GITHUB_ID !== undefined) {
      process.env.AUTH_GITHUB_ID = originalEnv.AUTH_GITHUB_ID;
    } else {
      delete process.env.AUTH_GITHUB_ID;
    }
    if (originalEnv.AUTH_GITHUB_SECRET !== undefined) {
      process.env.AUTH_GITHUB_SECRET = originalEnv.AUTH_GITHUB_SECRET;
    } else {
      delete process.env.AUTH_GITHUB_SECRET;
    }
  });

  it("should return true when AUTH_SECRET and GitHub OAuth credentials are set", () => {
    // Arrange
    process.env.AUTH_SECRET = "super-secret";
    process.env.AUTH_GITHUB_ID = "github-client-id";
    process.env.AUTH_GITHUB_SECRET = "github-client-secret";

    // Act
    const configured = isAuthConfigured();

    // Assert
    expect(configured).toBe(true);
  });

  it("should return true when falling back to NEXTAUTH_SECRET", () => {
    // Arrange
    process.env.NEXTAUTH_SECRET = "legacy-secret";
    process.env.AUTH_GITHUB_ID = "github-client-id";
    process.env.AUTH_GITHUB_SECRET = "github-client-secret";

    // Act
    const configured = isAuthConfigured();

    // Assert
    expect(configured).toBe(true);
  });

  it("should return false when secret is missing", () => {
    // Arrange
    process.env.AUTH_GITHUB_ID = "github-client-id";
    process.env.AUTH_GITHUB_SECRET = "github-client-secret";

    // Act
    const configured = isAuthConfigured();

    // Assert
    expect(configured).toBe(false);
  });

  it("should return false when AUTH_GITHUB_ID is missing", () => {
    // Arrange
    process.env.AUTH_SECRET = "super-secret";
    process.env.AUTH_GITHUB_SECRET = "github-client-secret";

    // Act
    const configured = isAuthConfigured();

    // Assert
    expect(configured).toBe(false);
  });

  it("should return false when AUTH_GITHUB_SECRET is missing", () => {
    // Arrange
    process.env.AUTH_SECRET = "super-secret";
    process.env.AUTH_GITHUB_ID = "github-client-id";

    // Act
    const configured = isAuthConfigured();

    // Assert
    expect(configured).toBe(false);
  });
});

describe("getSafeCallbackUrl", () => {
  it("should allow valid relative paths", () => {
    // Act & Assert
    expect(getSafeCallbackUrl("/")).toBe("/");
    expect(getSafeCallbackUrl("/workspace/page-123")).toBe("/workspace/page-123");
    expect(getSafeCallbackUrl("/setup/notion?tab=keys")).toBe("/setup/notion?tab=keys");
  });

  it("should fall back to '/' for null, undefined, or empty values", () => {
    // Act & Assert
    expect(getSafeCallbackUrl(null)).toBe("/");
    expect(getSafeCallbackUrl(undefined)).toBe("/");
    expect(getSafeCallbackUrl("")).toBe("/");
  });

  it("should reject external URLs and fall back to '/'", () => {
    // Act & Assert
    expect(getSafeCallbackUrl("https://evil.com")).toBe("/");
    expect(getSafeCallbackUrl("http://evil.com/workspace")).toBe("/");
    expect(getSafeCallbackUrl("javascript:alert(1)")).toBe("/");
  });

  it("should reject protocol-relative URLs and fall back to '/'", () => {
    // Act & Assert
    expect(getSafeCallbackUrl("//evil.com")).toBe("/");
    expect(getSafeCallbackUrl("//evil.com/path")).toBe("/");
  });

  it("should reject /login paths to prevent redirect loops", () => {
    // Act & Assert
    expect(getSafeCallbackUrl("/login")).toBe("/");
    expect(getSafeCallbackUrl("/login?error=AccessDenied")).toBe("/");
    expect(getSafeCallbackUrl("/login?callbackUrl=%2F")).toBe("/");
  });
});
