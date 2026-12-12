import { beforeEach, describe, expect, it } from "vitest";
import {
  getDashboardSettings,
  resetDashboardSettings,
  updateDashboardSettings,
} from "@/lib/dashboard-settings";

describe("Dashboard Settings Service", () => {
  beforeEach(() => {
    resetDashboardSettings();
  });

  it("test_should_return_null_visible_ids_by_default", async () => {
    const settings = await getDashboardSettings();

    expect(settings.visiblePageIds).toBeNull();
  });

  it("test_should_persist_and_retrieve_visible_page_ids", async () => {
    const targetIds = ["page-1", "page-3"];

    const updated = await updateDashboardSettings({ visiblePageIds: targetIds });
    const fetched = await getDashboardSettings();

    expect(updated.visiblePageIds).toEqual(targetIds);
    expect(updated.updatedAt).toBeDefined();
    expect(fetched.visiblePageIds).toEqual(targetIds);
  });

  it("test_should_allow_resetting_to_all_pages_visible", async () => {
    await updateDashboardSettings({ visiblePageIds: ["page-1"] });

    const updated = await updateDashboardSettings({ visiblePageIds: null });

    expect(updated.visiblePageIds).toBeNull();
  });
});
