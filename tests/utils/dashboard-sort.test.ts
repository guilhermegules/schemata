import { describe, expect, it } from "vitest";
import type { DashboardPageItem } from "@/types/dashboard";
import { sortDashboardPages } from "@/utils/dashboard-sort";

function createPage(
  id: string,
  title: string,
  lastEditedTime = "2026-01-01T00:00:00.000Z"
): DashboardPageItem {
  return {
    id,
    title,
    icon: "📄",
    lastEditedTime,
    url: `https://notion.so/${id}`,
  };
}

describe("sortDashboardPages", () => {
  it("test_should_sort_pages_alphabetically_ascending_case_insensitive", () => {
    const pages = [
      createPage("1", "Zephyr Gateway"),
      createPage("2", "alpha Service"),
      createPage("3", "Billing API"),
    ];

    const sorted = sortDashboardPages(pages, "title-asc");

    expect(sorted.map((p) => p.title)).toEqual([
      "alpha Service",
      "Billing API",
      "Zephyr Gateway",
    ]);
  });

  it("test_should_sort_pages_alphabetically_descending", () => {
    const pages = [
      createPage("1", "Alpha Service"),
      createPage("2", "Zephyr Gateway"),
      createPage("3", "Billing API"),
    ];

    const sorted = sortDashboardPages(pages, "title-desc");

    expect(sorted.map((p) => p.title)).toEqual([
      "Zephyr Gateway",
      "Billing API",
      "Alpha Service",
    ]);
  });

  it("test_should_sort_numeric_titles_naturally_without_mutating_input", () => {
    const pages = [
      createPage("1", "ADR 10"),
      createPage("2", "ADR 2"),
      createPage("3", "ADR 1"),
    ];

    const sorted = sortDashboardPages(pages, "title-asc");

    expect(sorted.map((p) => p.title)).toEqual(["ADR 1", "ADR 2", "ADR 10"]);
    expect(pages.map((p) => p.title)).toEqual(["ADR 10", "ADR 2", "ADR 1"]);
  });

  it("test_should_sort_pages_newest_first_by_lastEditedTime", () => {
    const pages = [
      createPage("1", "Old", "2025-01-10T10:00:00.000Z"),
      createPage("2", "Newest", "2026-06-15T12:00:00.000Z"),
      createPage("3", "Middle", "2026-02-01T08:00:00.000Z"),
    ];

    const sorted = sortDashboardPages(pages, "date-desc");

    expect(sorted.map((p) => p.title)).toEqual(["Newest", "Middle", "Old"]);
  });

  it("test_should_sort_pages_oldest_first_by_lastEditedTime", () => {
    const pages = [
      createPage("1", "Newest", "2026-06-15T12:00:00.000Z"),
      createPage("2", "Old", "2025-01-10T10:00:00.000Z"),
      createPage("3", "Middle", "2026-02-01T08:00:00.000Z"),
    ];

    const sorted = sortDashboardPages(pages, "date-asc");

    expect(sorted.map((p) => p.title)).toEqual(["Old", "Middle", "Newest"]);
  });
});
