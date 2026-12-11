import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockGetUserNotionCredentials } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockGetUserNotionCredentials: vi.fn(),
}));

vi.mock("@/lib/auth", async () => {
  const guard = await vi.importActual<typeof import("@/lib/auth-guard")>("@/lib/auth-guard");
  return {
    ...guard,
    auth: mockAuth,
  };
});

vi.mock("@/lib/notion-credentials", () => ({
  getUserNotionCredentials: mockGetUserNotionCredentials,
}));

import DashboardPage from "@/app/page";
import { DashboardView } from "@/components/DashboardView";

describe("Dashboard Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: {
        id: "gh-123",
        name: "Octocat",
        email: "octocat@github.com",
        image: "https://avatars.githubusercontent.com/u/583231?v=4",
      },
    });
    mockGetUserNotionCredentials.mockResolvedValue({
      apiKey: "ntn_mock_test",
    });
  });

  it("test_should_render_dashboard_page_with_dashboard_view_and_initial_props", async () => {
    // Act
    const page = await DashboardPage();

    // Assert
    expect(page).toBeDefined();
    expect(page.type).toBe(DashboardView);
    expect(Array.isArray(page.props.initialPages)).toBe(true);
    expect(page.props.initialSettings).toHaveProperty("visiblePageIds");
    expect(page.props.user).toEqual({
      id: "gh-123",
      name: "Octocat",
      email: "octocat@github.com",
      image: "https://avatars.githubusercontent.com/u/583231?v=4",
    });
  });
});
