import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppStatePersisted } from "@/types/diagram";

export interface PersistedExcalidrawScene {
  elements: readonly ExcalidrawElement[];
  appState?: Partial<AppStatePersisted>;
}

export interface NotionPageSummary {
  id: string;
  title: string;
  icon?: string;
  lastEditedTime: string;
  url: string;
  hasExcalidrawData?: boolean;
}

export interface NotionBlockItem {
  id: string;
  type: string;
  content: string;
  hasChildren: boolean;
}

export interface NotionPageDetail {
  page: NotionPageSummary;
  blocks: NotionBlockItem[];
  markdown?: string;
  markdownTruncated?: boolean;
  unknownBlockIds?: string[];
  linkedDiagramId?: string;
  excalidrawData?: PersistedExcalidrawScene;
}

export interface NotionSyncEmbedResponse {
  success: boolean;
  action: "updated" | "appended";
  blockId: string;
  embedUrl: string;
}

export interface NotionUpdateBlockItem {
  id: string;
  type: string;
  content: string;
}

export interface NotionUpdatePagePayload {
  title?: string;
  markdown?: string;
  blocks?: NotionUpdateBlockItem[];
}

export interface NotionMarkdownWarning {
  code: string;
  message: string;
}

export interface NotionUpdatePageResult {
  updatedTitle?: string;
  updatedBlockCount: number;
  markdownUpdated?: boolean;
  markdownTruncated?: boolean;
  unknownBlockIds?: string[];
  warnings?: NotionMarkdownWarning[];
}
