"use client";

import type React from "react";
import { ExcalidrawWrapper } from "@/components/ExcalidrawWrapper";
import { NotionReader } from "@/components/NotionReader";
import type { ResolvedTheme } from "@/lib/UseTheme";
import type { SessionUser } from "@/types/auth";
import type { DiagramDocument } from "@/types/diagram";
import type { NotionPageDetail } from "@/types/notion";

export interface WorkspaceLayoutViewProps {
  pageDetail: NotionPageDetail;
  diagram: DiagramDocument;
  user?: SessionUser | null;
  splitRatio: number;
  isSidebarCollapsed: boolean;
  resolvedTheme: ResolvedTheme;
  onExpandSidebar: () => void;
  onCollapseSidebar: () => void;
  onStartDragging: () => void;
}

export function WorkspaceLayoutView({
  pageDetail,
  diagram,
  user,
  splitRatio,
  isSidebarCollapsed,
  resolvedTheme,
  onExpandSidebar,
  onCollapseSidebar,
  onStartDragging,
}: WorkspaceLayoutViewProps): React.JSX.Element {
  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-white dark:bg-zinc-950">
      {isSidebarCollapsed && (
        <button
          type="button"
          onClick={onExpandSidebar}
          title="Show Document Pane (Ctrl+\)"
          className="absolute left-3 top-3 z-30 flex items-center gap-1.5 rounded-md bg-white/90 dark:bg-zinc-800/90 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 shadow-md backdrop-blur-sm border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
          <span className="hidden sm:inline">Show Document</span>
        </button>
      )}

      {!isSidebarCollapsed && (
        <>
          <div style={{ width: `${splitRatio}%` }} className="h-full flex-shrink-0">
            <NotionReader
              pageDetail={pageDetail}
              diagramId={diagram.id}
              onCollapse={onCollapseSidebar}
              user={user}
            />
          </div>

          <div
            className="w-1.5 cursor-col-resize bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-400 dark:hover:bg-zinc-600 transition flex-shrink-0"
            onMouseDown={onStartDragging}
          />
        </>
      )}

      <div className="h-full flex-1">
        <ExcalidrawWrapper
          diagramId={diagram.id}
          notionPageId={pageDetail.page.id}
          initialElements={diagram.elements}
          initialAppState={diagram.appState}
          theme={resolvedTheme}
        />
      </div>
    </div>
  );
}
