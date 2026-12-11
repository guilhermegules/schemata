import type React from "react";
import { DashboardView } from "@/components/DashboardView";
import { getDashboardSettings } from "@/lib/dashboard-settings";
import { diagramService } from "@/lib/diagram-service";
import { listNotionDatabasePages } from "@/lib/notion";
import { requireNotionRouteSession } from "@/lib/route-session";
import type { DashboardPageItem } from "@/types/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage(): Promise<React.JSX.Element> {
  const { user, userCredentials } = await requireNotionRouteSession("/");

  const [pages, settings] = await Promise.all([
    listNotionDatabasePages(userCredentials),
    getDashboardSettings(),
  ]);

  const diagramResults = await Promise.allSettled(
    pages.map((page) => diagramService.getByNotionPageId(page.id))
  );

  const pagesWithDiagrams: DashboardPageItem[] = pages.map((page, index) => {
    const result = diagramResults[index];
    const diagram = result.status === "fulfilled" ? result.value : null;
    return {
      ...page,
      diagramId: diagram?.id,
      diagramTitle: diagram?.title,
    };
  });

  return <DashboardView initialPages={pagesWithDiagrams} initialSettings={settings} user={user} />;
}
