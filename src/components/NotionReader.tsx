"use client";

import type React from "react";
import { NotionReaderView } from "@/components/NotionReaderView";
import { DEFAULT_NOTION_PAGE_ICON } from "@/constants/notion-reader";
import { useNotionReader } from "@/hooks/useNotionReader";
import type { NotionReaderProps } from "@/types/notion-reader";

export type { NotionReaderProps };

export function NotionReader({
  pageDetail,
  diagramId,
  onCollapse,
  user,
}: NotionReaderProps): React.JSX.Element {
  const {
    title,
    markdown,
    saveStatus,
    hasWarning,
    syncStatus,
    syncMessage,
    handleTitleChange,
    handleMarkdownChange,
    handleManualSave,
    handleSyncToNotion,
  } = useNotionReader({ pageDetail, diagramId });

  return (
    <NotionReaderView
      pageIcon={pageDetail.page.icon || DEFAULT_NOTION_PAGE_ICON}
      title={title}
      markdown={markdown}
      saveStatus={saveStatus}
      hasWarning={hasWarning}
      syncStatus={syncStatus}
      syncMessage={syncMessage}
      canSync={Boolean(diagramId)}
      onTitleChange={handleTitleChange}
      onMarkdownChange={handleMarkdownChange}
      onManualSave={handleManualSave}
      onSyncToNotion={() => {
        void handleSyncToNotion();
      }}
      onCollapse={onCollapse}
      user={user}
    />
  );
}
