import { requestJson } from "@/services/http-client";
import type { DashboardPageItem } from "@/types/dashboard";
import { isRecord } from "@/utils/type-guards";

export interface CreateNotionPageInput {
  title: string;
  icon: string;
}

export interface CreateNotionPageResponse {
  page: DashboardPageItem;
  diagramId?: string;
}

function parseCreatePageResponse(raw: unknown): CreateNotionPageResponse | null {
  if (!isRecord(raw) || !isRecord(raw.page)) {
    return null;
  }
  const page = raw.page;
  if (
    typeof page.id !== "string" ||
    typeof page.title !== "string" ||
    typeof page.lastEditedTime !== "string" ||
    typeof page.url !== "string"
  ) {
    return null;
  }
  return {
    page: {
      id: page.id,
      title: page.title,
      icon: typeof page.icon === "string" ? page.icon : undefined,
      lastEditedTime: page.lastEditedTime,
      url: page.url,
      diagramId: typeof page.diagramId === "string" ? page.diagramId : undefined,
      diagramTitle: typeof page.diagramTitle === "string" ? page.diagramTitle : undefined,
    },
    diagramId: typeof raw.diagramId === "string" ? raw.diagramId : undefined,
  };
}

export async function createNotionPageRequest(
  input: CreateNotionPageInput,
  fetchFn?: typeof fetch
): Promise<CreateNotionPageResponse> {
  const raw = await requestJson("/api/notion/pages", {
    method: "POST",
    body: input,
    errorMessage: "Failed to create page",
    useResponseError: true,
    fetchFn,
  });

  const parsed = parseCreatePageResponse(raw);
  if (!parsed) {
    throw new Error("Invalid response when creating page");
  }
  return parsed;
}

export async function updateDashboardSettingsRequest(
  visiblePageIds: string[],
  fetchFn?: typeof fetch
): Promise<void> {
  await requestJson("/api/dashboard/settings", {
    method: "PUT",
    body: { visiblePageIds },
    errorMessage: "Failed to save settings",
    useResponseError: true,
    fetchFn,
  });
}
