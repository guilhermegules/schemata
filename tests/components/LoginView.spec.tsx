import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-auth/react", () => ({
  signIn: vi.fn().mockResolvedValue(undefined),
}));

import { LoginView, resolveAuthError, shouldAutoRedirectToGitHub } from "@/components/LoginView";

describe("LoginView helpers", () => {
  describe("shouldAutoRedirectToGitHub", () => {
    it("returns true when neither error nor loggedOut is set", () => {
      expect(shouldAutoRedirectToGitHub()).toBe(true);
      expect(shouldAutoRedirectToGitHub(undefined, false)).toBe(true);
    });

    it("returns false when error is present", () => {
      expect(shouldAutoRedirectToGitHub("AccessDenied", false)).toBe(false);
      expect(shouldAutoRedirectToGitHub("Configuration")).toBe(false);
    });

    it("returns false when loggedOut is true", () => {
      expect(shouldAutoRedirectToGitHub(undefined, true)).toBe(false);
    });

    it("returns false when both error and loggedOut are set", () => {
      expect(shouldAutoRedirectToGitHub("OAuthSignin", true)).toBe(false);
    });
  });

  describe("resolveAuthError", () => {
    it("returns null when error is undefined or empty", () => {
      expect(resolveAuthError(undefined)).toBeNull();
      expect(resolveAuthError("")).toBeNull();
    });

    it("maps all known AuthErrorCode values to exact titles and descriptions", () => {
      const accessDenied = resolveAuthError("AccessDenied");
      expect(accessDenied?.title).toBe("Access denied");
      expect(accessDenied?.description).toBeTruthy();

      const configuration = resolveAuthError("Configuration");
      expect(configuration?.title).toBe("Authentication misconfigured");
      expect(configuration?.description).toBeTruthy();

      const oauthCallback = resolveAuthError("OAuthCallbackError");
      expect(oauthCallback?.title).toBe("GitHub sign-in cancelled or failed");
      expect(oauthCallback?.description).toBeTruthy();

      const oauthSignin = resolveAuthError("OAuthSignin");
      expect(oauthSignin?.title).toBe("Unable to start GitHub sign-in");
      expect(oauthSignin?.description).toBeTruthy();

      const defaultError = resolveAuthError("Default");
      expect(defaultError?.title).toBe("Authentication error");
      expect(defaultError?.description).toBeTruthy();
    });

    it("falls back to Default for unknown error codes", () => {
      const unknown = resolveAuthError("SomeUnknownErrorCode");
      expect(unknown).toEqual(resolveAuthError("Default"));
      expect(unknown?.title).toBe("Authentication error");
    });
  });
});

describe("LoginView component", () => {
  it("renders AccessDenied alert and active Continue with GitHub button", () => {
    const html = renderToStaticMarkup(<LoginView callbackUrl="/" error="AccessDenied" />);

    expect(html).toContain('role="alert"');
    expect(html).toContain("Access denied");
    expect(html).toContain("Continue with GitHub");
    expect(html).not.toContain("Redirecting to GitHub...");
  });

  it("renders Configuration alert when auth is misconfigured", () => {
    const html = renderToStaticMarkup(<LoginView callbackUrl="/" error="Configuration" />);

    expect(html).toContain('role="alert"');
    expect(html).toContain("Authentication misconfigured");
    expect(html).toContain("Continue with GitHub");
  });

  it("renders signed-out status banner when loggedOut is true and no error is present", () => {
    const html = renderToStaticMarkup(<LoginView callbackUrl="/" loggedOut={true} />);

    expect(html).toContain('role="status"');
    expect(html).toContain("You have been signed out.");
    expect(html).toContain("Continue with GitHub");
    expect(html).not.toContain('role="alert"');
  });

  it("renders default auto-redirecting disabled state when no error or loggedOut", () => {
    const html = renderToStaticMarkup(<LoginView callbackUrl="/workspace/123" />);

    expect(html).toContain("Redirecting to GitHub...");
    expect(html).toContain("disabled");
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('role="status"');
  });
});
