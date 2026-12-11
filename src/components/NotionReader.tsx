"use client";

import type React from "react";
import { NotionReaderView } from "@/components/NotionReaderView";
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
      pageIcon={pageDetail.page.icon || "📄"}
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
