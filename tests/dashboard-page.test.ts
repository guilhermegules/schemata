import { describe, expect, it } from "vitest";
import DashboardPage from "@/app/page";
import { DashboardView } from "@/components/DashboardView";

describe("Dashboard Page", () => {
  it("test_should_render_dashboard_page_with_dashboard_view_and_initial_props", async () => {
    const page = await DashboardPage();

    expect(page).toBeDefined();
    expect(page.type).toBe(DashboardView);
    expect(Array.isArray(page.props.initialPages)).toBe(true);
    expect(page.props.initialSettings).toHaveProperty("visiblePageIds");
  });
});
