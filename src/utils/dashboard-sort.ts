import type { DashboardPageItem } from "@/types/dashboard";

export type DashboardSortOption = "date-desc" | "date-asc" | "title-asc" | "title-desc";

function parseTimestamp(isoTimestamp: string): number {
  const time = Date.parse(isoTimestamp);
  return Number.isNaN(time) ? 0 : time;
}

export function sortDashboardPages(
  pages: readonly DashboardPageItem[],
  option: DashboardSortOption
): DashboardPageItem[] {
  return [...pages].sort((a, b) => {
    switch (option) {
      case "title-asc":
        return a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true });
      case "title-desc":
        return b.title.localeCompare(a.title, undefined, { sensitivity: "base", numeric: true });
      case "date-asc":
        return parseTimestamp(a.lastEditedTime) - parseTimestamp(b.lastEditedTime);
      default:
        return parseTimestamp(b.lastEditedTime) - parseTimestamp(a.lastEditedTime);
    }
  });
}
