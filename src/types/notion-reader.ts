import type { SessionUser } from "@/types/auth";
import type { NotionPageDetail } from "@/types/notion";
import type { SaveStatus, SyncEmbedAction, SyncStatus } from "@/types/notion-reader-status";

export interface NotionReaderProps {
  pageDetail: NotionPageDetail;
  diagramId?: string;
  onCollapse?: () => void;
  user?: SessionUser | null;
}

export interface SaveNotionPageInput {
  title?: string;
  markdown?: string;
}

export interface SaveNotionPageResponse {
  markdownTruncated?: boolean;
  unknownBlockIds?: string[];
}

export interface SyncEmbedResponse {
  action?: SyncEmbedAction;
}

export interface NotionReaderSavedSnapshot {
  title: string;
  markdown: string;
}

export interface UseNotionReaderParams {
  pageDetail: NotionPageDetail;
  diagramId?: string;
}

export interface UseNotionReaderResult {
  title: string;
  markdown: string;
  saveStatus: SaveStatus;
  hasWarning: boolean;
  syncStatus: SyncStatus;
  syncMessage: string;
  handleTitleChange: (nextTitle: string) => void;
  handleMarkdownChange: (nextMarkdown: string) => void;
  handleManualSave: () => void;
  handleSyncToNotion: () => Promise<void>;
}

export interface NotionReaderViewProps {
  pageIcon: string;
  title: string;
  markdown: string;
  saveStatus: SaveStatus;
  hasWarning: boolean;
  syncStatus: SyncStatus;
  syncMessage: string;
  canSync: boolean;
  onTitleChange: (nextTitle: string) => void;
  onMarkdownChange: (nextMarkdown: string) => void;
  onManualSave: () => void;
  onSyncToNotion: () => void;
  onCollapse?: () => void;
  user?: SessionUser | null;
}
