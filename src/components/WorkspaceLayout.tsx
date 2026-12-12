"use client";

import type React from "react";
import { WorkspaceLayoutView } from "@/components/WorkspaceLayoutView";
import { useWorkspaceLayout } from "@/hooks/useWorkspaceLayout";
import type { SessionUser } from "@/types/auth";
import type { DiagramDocument } from "@/types/diagram";
import type { NotionPageDetail } from "@/types/notion";

export interface WorkspaceLayoutProps {
  pageDetail: NotionPageDetail;
  diagram: DiagramDocument;
  user?: SessionUser | null;
}

export function WorkspaceLayout({
  pageDetail,
  diagram,
  user,
}: WorkspaceLayoutProps): React.JSX.Element {
  const {
    splitRatio,
    isSidebarCollapsed,
    resolvedTheme,
    handleExpandSidebar,
    handleCollapseSidebar,
    handleStartDragging,
  } = useWorkspaceLayout();

  return (
    <WorkspaceLayoutView
      pageDetail={pageDetail}
      diagram={diagram}
      user={user}
      splitRatio={splitRatio}
      isSidebarCollapsed={isSidebarCollapsed}
      resolvedTheme={resolvedTheme}
      onExpandSidebar={handleExpandSidebar}
      onCollapseSidebar={handleCollapseSidebar}
      onStartDragging={handleStartDragging}
    />
  );
}
