import { redirect } from "next/navigation";
import type React from "react";
import { DashboardView } from "@/components/DashboardView";
import { auth } from "@/lib/auth";
import { isAuthorizedSession, toSessionUser } from "@/lib/auth-guard";
import { getDashboardSettings } from "@/lib/dashboard-settings";
import { diagramService } from "@/lib/diagram-service";
import { listNotionDatabasePages } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import type { DashboardPageItem } from "@/types/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage(): Promise<React.JSX.Element> {
  let session = null;
  try {
    session = await auth();
  } catch {
    redirect("/login?error=Configuration&callbackUrl=%2F");
  }

  if (!isAuthorizedSession(session)) {
    redirect("/login?callbackUrl=%2F");
  }

  const userCredentials = await getUserNotionCredentials(session?.user?.id);
  if (!userCredentials) {
    redirect("/setup/notion?callbackUrl=%2F");
  }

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
      user={toSessionUser(session)}
    />
  );
}
