import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({
    user: { id: "gh-1", name: "User", email: "user@example.com", image: null },
  }),
}));

vi.mock("@/lib/notion-credentials", () => ({
  getUserNotionCredentials: vi.fn().mockResolvedValue({ apiKey: "ntn_mock_test" }),
}));

import { PATCH } from "@/app/api/notion/[pageId]/route";
import DashboardPage from "@/app/page";
import { diagramService } from "@/lib/diagram-service";
import { createNotionPage, getNotionPageDetail, listNotionDatabasePages } from "@/lib/notion";
import type { DashboardPageItem } from "@/types/dashboard";

describe("Home Page and Detail Page Synchronization", () => {
  beforeEach(() => {
    delete process.env.NOTION_DATABASE_ID;
  });

  it("test_should_synchronize_page_creation_between_home_and_detail", async () => {
    // Arrange
    const title = "Realtime Sync Architecture";
    const icon = "🛰️";

    // Act
    const createdPage = await createNotionPage({ title, icon });
    const diagram = await diagramService.create({
      title: `${createdPage.title} Architecture`,
      notionPageId: createdPage.id,
    });

    const detail = await getNotionPageDetail(createdPage.id);
    const databasePages = await listNotionDatabasePages();
    const dashboardElement = await DashboardPage();
    const initialPages = dashboardElement.props.initialPages as DashboardPageItem[];
    const match = initialPages.find((p) => p.id === createdPage.id);

    // Assert
    expect(detail.page.title).toBe(title);
    expect(detail.page.icon).toBe(icon);
    expect(databasePages.some((p) => p.id === createdPage.id && p.title === title)).toBe(true);
    expect(match).toBeDefined();
    expect(match?.title).toBe(title);
    expect(match?.diagramId).toBe(diagram.id);
  });

  it("test_should_synchronize_title_updates_across_detail_diagram_and_home", async () => {
    // Arrange
    const initialTitle = "Original Architecture";
    const updatedTitle = "Refactored Ingestion Architecture";
    const created = await createNotionPage({ title: initialTitle, icon: "📐" });
    await diagramService.create({
      title: `${initialTitle} Architecture`,
      notionPageId: created.id,
    });

    const req = new Request(`http://localhost/api/notion/${created.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: updatedTitle }),
    });

    // Act
    const res = await PATCH(req, {
      params: Promise.resolve({ pageId: created.id }),
    });

    // Assert
    expect(res.status).toBe(200);

    const detailAfter = await getNotionPageDetail(created.id);
    expect(detailAfter.page.title).toBe(updatedTitle);

    const linkedDiagram = await diagramService.getByNotionPageId(created.id);
    expect(linkedDiagram?.title).toBe(`${updatedTitle} Architecture`);

    const dashboardElement = await DashboardPage();
    const initialPages = dashboardElement.props.initialPages as DashboardPageItem[];
    const pageInDashboard = initialPages.find((p) => p.id === created.id);
    expect(pageInDashboard?.title).toBe(updatedTitle);
    expect(pageInDashboard?.diagramTitle).toBe(`${updatedTitle} Architecture`);
  });
});
