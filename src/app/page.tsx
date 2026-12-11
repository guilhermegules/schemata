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

  const pagesWithDiagrams: DashboardPageItem[] = await Promise.all(
    pages.map(async (page) => {
      const diagram = await diagramService.getByNotionPageId(page.id);
      return {
        ...page,
        diagramId: diagram?.id,
        diagramTitle: diagram?.title,
      };
    })
  );

  return (
    <DashboardView
      initialPages={pagesWithDiagrams}
      initialSettings={settings}
      user={user}
    />
  );
}
