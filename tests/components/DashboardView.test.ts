import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

import { DashboardView } from "@/components/DashboardView";
import type { DashboardPageItem, DashboardSettings } from "@/types/dashboard";

describe("DashboardView Component", () => {
  const mockPages: DashboardPageItem[] = [
    {
      id: "page-1",
      title: "Core System Architecture",
      icon: "🏗️",
      lastEditedTime: "2026-11-20T10:00:00Z",
      url: "https://notion.so/page-1",
      diagramId: "diag-1",
      diagramTitle: "Core System Architecture Diagram",
    },
    {
      id: "page-2",
      title: "Legacy Monolith Notes",
      icon: "⚡",
      lastEditedTime: "2026-11-20T11:00:00Z",
      url: "https://notion.so/page-2",
    },
  ];

  const defaultSettings: DashboardSettings = {
    visiblePageIds: null,
  };

  it("test_should_render_page_cards_and_controls", () => {
    // Arrange
    const props = {
      initialPages: mockPages,
      initialSettings: defaultSettings,
    };

    // Act
    const html = ReactDOMServer.renderToString(React.createElement(DashboardView, props));

    // Assert
    expect(html).toContain("Schemata");
    expect(html).toContain("Schemata logo");
    expect(html).toContain("Core System Architecture");
    expect(html).toContain("Legacy Monolith Notes");
    expect(html).toContain("New Page");
    expect(html).toContain("Visibility");
    expect(html).toContain("/workspace/page-1");
    expect(html).toContain("/workspace/page-2");
    expect(html).toContain("Core System Architecture Diagram");
  });

  it("test_should_respect_visible_page_ids_filter", () => {
    // Arrange
    const filteredSettings: DashboardSettings = {
      visiblePageIds: ["page-1"],
    };

    // Act
    const html = ReactDOMServer.renderToString(
      React.createElement(DashboardView, {
        initialPages: mockPages,
        initialSettings: filteredSettings,
      })
    );

    // Assert
    expect(html).toContain("Core System Architecture");
    expect(html).not.toContain("Legacy Monolith Notes");
  });
});
