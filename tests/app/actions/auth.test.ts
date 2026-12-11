import { beforeEach, describe, expect, it, vi } from "vitest";

const signOutMock = vi.fn();
const clearUserNotionCredentialsMock = vi.fn();

vi.mock("@/lib/auth", () => ({
  signOut: (...args: unknown[]) => signOutMock(...args),
}));

vi.mock("@/lib/notion-credentials", () => ({
  clearUserNotionCredentials: (...args: unknown[]) => clearUserNotionCredentialsMock(...args),
}));

import { signOutUser } from "@/app/actions/auth";

describe("signOutUser server action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearUserNotionCredentialsMock.mockResolvedValue(undefined);
    signOutMock.mockResolvedValue(undefined);
  });

  it("test_should_clear_notion_credentials_and_sign_out_to_logged_out_login", async () => {
    // Act
    await signOutUser();

    // Assert
    expect(clearUserNotionCredentialsMock).toHaveBeenCalledTimes(1);
    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(signOutMock).toHaveBeenCalledWith({ redirectTo: "/login?loggedOut=1" });
  });
});
