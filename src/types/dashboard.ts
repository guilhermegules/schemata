import type { NotionPageSummary } from "./notion";

export interface DashboardPageItem extends NotionPageSummary {
  diagramId?: string;
  diagramTitle?: string;
}

export interface DashboardSettings {
  visiblePageIds: string[] | null;
  updatedAt?: string;
}

export interface CreatePagePayload {
  title: string;
  icon?: string;
}

export interface CreatePageResult {
  page: NotionPageSummary;
  diagramId?: string;
}
