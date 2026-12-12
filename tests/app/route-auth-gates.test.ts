import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRedirect,
  mockNotFound,
  mockAuth,
  mockGetUserNotionCredentials,
  mockListNotionDatabasePages,
  mockGetNotionPageDetail,
  mockIsValidNotionId,
  mockGetDashboardSettings,
  mockDiagramGetById,
  mockDiagramGetByNotionPageId,
  mockDiagramCreate,
  mockDiagramUpdate,
} = vi.hoisted(() => ({
  mockRedirect: vi.fn((url: string): never => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  mockNotFound: vi.fn((): never => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  mockAuth: vi.fn(),
  mockGetUserNotionCredentials: vi.fn(),
  mockListNotionDatabasePages: vi.fn(),
  mockGetNotionPageDetail: vi.fn(),
  mockIsValidNotionId: vi.fn(),
  mockGetDashboardSettings: vi.fn(),
  mockDiagramGetById: vi.fn(),
  mockDiagramGetByNotionPageId: vi.fn(),
  mockDiagramCreate: vi.fn(),
  mockDiagramUpdate: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mockRedirect,
  notFound: mockNotFound,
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

vi.mock("@/lib/notion", () => ({
  listNotionDatabasePages: mockListNotionDatabasePages,
  getNotionPageDetail: mockGetNotionPageDetail,
  isValidNotionId: mockIsValidNotionId,
}));

vi.mock("@/lib/dashboard-settings", () => ({
  getDashboardSettings: mockGetDashboardSettings,
}));

vi.mock("@/lib/diagram-service", () => ({
  diagramService: {
    getById: mockDiagramGetById,
    getByNotionPageId: mockDiagramGetByNotionPageId,
    create: mockDiagramCreate,
    update: mockDiagramUpdate,
  },
}));

import EmbedPage from "@/app/embed/[diagramId]/page";
import DashboardPage from "@/app/page";
import WorkspacePage from "@/app/workspace/[pageId]/page";
import { ExcalidrawWrapper } from "@/components/ExcalidrawWrapper";
import { WorkspaceLayout } from "@/components/WorkspaceLayout";

describe("Route Auth & Notion Setup Gates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDashboardSettings.mockResolvedValue({ visiblePageIds: null });
    mockListNotionDatabasePages.mockResolvedValue([]);
    mockIsValidNotionId.mockReturnValue(false);
  });

  describe("DashboardPage (/)", () => {
    it("redirects unauthenticated visitors to /login with root callbackUrl", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(DashboardPage()).rejects.toThrow("NEXT_REDIRECT:/login?callbackUrl=%2F");
      expect(mockRedirect).toHaveBeenCalledWith("/login?callbackUrl=%2F");
    });

    it("redirects to /login with Configuration error when auth() throws", async () => {
      // Arrange
      mockAuth.mockRejectedValueOnce(new Error("MissingSecret"));

      // Act & Assert
      await expect(DashboardPage()).rejects.toThrow(
        "NEXT_REDIRECT:/login?error=Configuration&callbackUrl=%2F"
      );
      expect(mockRedirect).toHaveBeenCalledWith("/login?error=Configuration&callbackUrl=%2F");
    });

    it("redirects authenticated users without Notion credentials to /setup/notion", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce({
        user: { id: "gh-1", name: "Octocat", email: "octocat@github.com", image: null },
      });
      mockGetUserNotionCredentials.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(DashboardPage()).rejects.toThrow("NEXT_REDIRECT:/setup/notion?callbackUrl=%2F");
      expect(mockRedirect).toHaveBeenCalledWith("/setup/notion?callbackUrl=%2F");
    });
  });

  describe("WorkspacePage (/workspace/[pageId])", () => {
    it("redirects unauthenticated visitors to /login with encoded workspace callbackUrl", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(WorkspacePage({ params: Promise.resolve({ pageId: "page-1" }) })).rejects.toThrow(
        "NEXT_REDIRECT:/login?callbackUrl=%2Fworkspace%2Fpage-1"
      );
      expect(mockRedirect).toHaveBeenCalledWith("/login?callbackUrl=%2Fworkspace%2Fpage-1");
    });

    it("redirects authenticated users without Notion credentials to /setup/notion", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce({
        user: { id: "gh-2", name: "Octocat", email: "octocat@github.com", image: null },
      });
      mockGetUserNotionCredentials.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(WorkspacePage({ params: Promise.resolve({ pageId: "page-1" }) })).rejects.toThrow(
        "NEXT_REDIRECT:/setup/notion?callbackUrl=%2Fworkspace%2Fpage-1"
      );
      expect(mockRedirect).toHaveBeenCalledWith("/setup/notion?callbackUrl=%2Fworkspace%2Fpage-1");
    });

    it("renders WorkspaceLayout with user and passes Notion credentials when authenticated", async () => {
      // Arrange
      const credentials = { apiKey: "ntn_user_token", databaseId: "db-123" };
      const pageDetail = {
        page: {
          id: "page-1",
          title: "System Design",
          url: "https://notion.so/page-1",
          lastEditedTime: "2026-12-11T00:00:00.000Z",
        },
        markdown: "# Design",
        blocks: [],
      };
      const diagram = {
        id: "diag-1",
        title: "System Design Architecture",
        notionPageId: "page-1",
        elements: [],
        appState: {},
        createdAt: "2026-12-11T00:00:00.000Z",
        updatedAt: "2026-12-11T00:00:00.000Z",
      };

      mockAuth.mockResolvedValueOnce({
        user: {
          id: "gh-2",
          name: "Octocat",
          email: "octocat@github.com",
          image: "https://avatars.githubusercontent.com/u/1",
        },
      });
      mockGetUserNotionCredentials.mockResolvedValueOnce(credentials);
      mockGetNotionPageDetail.mockResolvedValueOnce(pageDetail);
      mockDiagramGetByNotionPageId.mockResolvedValueOnce(diagram);

      // Act
      const element = await WorkspacePage({ params: Promise.resolve({ pageId: "page-1" }) });

      // Assert
      expect(mockGetNotionPageDetail).toHaveBeenCalledWith("page-1", credentials);
      expect(element.type).toBe(WorkspaceLayout);
      expect(element.props.user).toEqual({
        id: "gh-2",
        name: "Octocat",
        email: "octocat@github.com",
        image: "https://avatars.githubusercontent.com/u/1",
      });
    });
  });

  describe("EmbedPage (/embed/[diagramId])", () => {
    const sampleDiagram = {
      id: "diag-public",
      title: "Public Architecture",
      notionPageId: "non-notion-id",
      elements: [],
      appState: {},
      createdAt: "2026-12-11T00:00:00.000Z",
      updatedAt: "2026-12-11T00:00:00.000Z",
    };

    it("renders ExcalidrawWrapper in read-only mode without redirecting when unauthenticated", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(null);
      mockGetUserNotionCredentials.mockResolvedValueOnce(null);
      mockDiagramGetById.mockResolvedValueOnce(sampleDiagram);

      // Act
      const element = await EmbedPage({ params: Promise.resolve({ diagramId: "diag-public" }) });

      // Assert
      expect(mockRedirect).not.toHaveBeenCalled();
      expect(element.props.children.type).toBe(ExcalidrawWrapper);
      expect(element.props.children.props.isReadOnly).toBe(true);
    });

    it("renders ExcalidrawWrapper in editable mode when authenticated", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce({
        user: { id: "gh-3", name: "Octocat", email: "octocat@github.com", image: null },
      });
      mockGetUserNotionCredentials.mockResolvedValueOnce({ apiKey: "ntn_user_token" });
      mockDiagramGetById.mockResolvedValueOnce(sampleDiagram);

      // Act
      const element = await EmbedPage({ params: Promise.resolve({ diagramId: "diag-public" }) });

      // Assert
      expect(mockRedirect).not.toHaveBeenCalled();
      expect(element.props.children.type).toBe(ExcalidrawWrapper);
      expect(element.props.children.props.isReadOnly).toBe(false);
    });

    it("renders ExcalidrawWrapper in read-only mode without crashing when auth() throws", async () => {
      // Arrange
      mockAuth.mockRejectedValueOnce(new Error("MissingSecret"));
      mockGetUserNotionCredentials.mockResolvedValueOnce(null);
      mockDiagramGetById.mockResolvedValueOnce(sampleDiagram);

      // Act
      const element = await EmbedPage({ params: Promise.resolve({ diagramId: "diag-public" }) });

      // Assert
      expect(mockRedirect).not.toHaveBeenCalled();
      expect(element.props.children.type).toBe(ExcalidrawWrapper);
      expect(element.props.children.props.isReadOnly).toBe(true);
    });
  });
});
