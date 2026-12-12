"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  NOTION_READER_AUTOSAVE_DEBOUNCE_MS,
  NOTION_READER_SAVE_STATUS_RESET_MS,
  NOTION_READER_SYNC_STATUS_RESET_MS,
} from "@/constants/notion-reader";
import { blocksToMarkdown } from "@/lib/notion-markdown";
import { notionReaderService } from "@/services/notion-reader-service";
import type { NotionPageDetail } from "@/types/notion";
import type {
  NotionReaderSavedSnapshot,
  SaveNotionPageInput,
  UseNotionReaderParams,
  UseNotionReaderResult,
} from "@/types/notion-reader";
import type { SaveStatus, SyncStatus } from "@/types/notion-reader-status";

function resolveInitialMarkdown(pageDetail: NotionPageDetail): string {
  return pageDetail.markdown !== undefined
    ? pageDetail.markdown
    : blocksToMarkdown(pageDetail.blocks);
}

function hasSafeSyncWarning(pageDetail: NotionPageDetail): boolean {
  return Boolean(pageDetail.markdownTruncated || (pageDetail.unknownBlockIds?.length ?? 0) > 0);
}

export function useNotionReader({
  pageDetail,
  diagramId,
}: UseNotionReaderParams): UseNotionReaderResult {
  const initialMarkdown = resolveInitialMarkdown(pageDetail);

  const [title, setTitle] = useState<string>(pageDetail.page.title);
  const [markdown, setMarkdown] = useState<string>(initialMarkdown);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [hasWarning, setHasWarning] = useState<boolean>(hasSafeSyncWarning(pageDetail));
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncMessage, setSyncMessage] = useState<string>("");

  const titleRef = useRef<string>(pageDetail.page.title);
  const markdownRef = useRef<string>(initialMarkdown);
  const lastSavedRef = useRef<NotionReaderSavedSnapshot>({
    title: pageDetail.page.title,
    markdown: initialMarkdown,
  });
  const saveStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const nextMarkdown = resolveInitialMarkdown(pageDetail);

    titleRef.current = pageDetail.page.title;
    markdownRef.current = nextMarkdown;
    setTitle(pageDetail.page.title);
    setMarkdown(nextMarkdown);
    lastSavedRef.current = { title: pageDetail.page.title, markdown: nextMarkdown };
    setSaveStatus("idle");
    setHasWarning(hasSafeSyncWarning(pageDetail));
  }, [pageDetail]);

  useEffect(() => {
    return () => {
      if (saveStatusTimerRef.current) {
        clearTimeout(saveStatusTimerRef.current);
      }
      if (syncStatusTimerRef.current) {
        clearTimeout(syncStatusTimerRef.current);
      }
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  const persistChanges = useCallback(
    async (nextTitle: string, nextMarkdown: string) => {
      if (
        nextTitle === lastSavedRef.current.title &&
        nextMarkdown === lastSavedRef.current.markdown
      ) {
        return;
      }

      setSaveStatus("saving");

      const payload: SaveNotionPageInput = {
        ...(nextTitle !== lastSavedRef.current.title ? { title: nextTitle } : {}),
        ...(nextMarkdown !== lastSavedRef.current.markdown ? { markdown: nextMarkdown } : {}),
      };

      try {
        const data = await notionReaderService.savePage(pageDetail.page.id, payload);

        lastSavedRef.current = { title: nextTitle, markdown: nextMarkdown };
        setSaveStatus("saved");

        if (data.markdownTruncated || (data.unknownBlockIds?.length ?? 0) > 0) {
          setHasWarning(true);
        }

        if (saveStatusTimerRef.current) {
          clearTimeout(saveStatusTimerRef.current);
        }
        saveStatusTimerRef.current = setTimeout(
          () => setSaveStatus("idle"),
          NOTION_READER_SAVE_STATUS_RESET_MS
        );
      } catch {
        setSaveStatus("error");
      }
    },
    [pageDetail.page.id]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (autosaveTimerRef.current) {
          clearTimeout(autosaveTimerRef.current);
          autosaveTimerRef.current = null;
        }
        void persistChanges(title, markdown);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [markdown, persistChanges, title]);

  const scheduleAutosave = (nextTitle: string, nextMarkdown: string) => {
    setSaveStatus("unsaved");
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = setTimeout(() => {
      autosaveTimerRef.current = null;
      void persistChanges(nextTitle, nextMarkdown);
    }, NOTION_READER_AUTOSAVE_DEBOUNCE_MS);
  };

  const handleTitleChange = (nextTitle: string) => {
    titleRef.current = nextTitle;
    setTitle(nextTitle);
    scheduleAutosave(nextTitle, markdownRef.current);
  };

  const handleMarkdownChange = (nextMarkdown: string) => {
    markdownRef.current = nextMarkdown;
    setMarkdown(nextMarkdown);
    scheduleAutosave(titleRef.current, nextMarkdown);
  };

  const handleManualSave = () => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    void persistChanges(titleRef.current, markdownRef.current);
  };

  const handleSyncToNotion = async () => {
    if (!diagramId) return;

    setSyncStatus("syncing");
    setSyncMessage("");

    try {
      const data = await notionReaderService.syncEmbed(pageDetail.page.id, diagramId);
      const actionLabel = data.action ?? "synced";
      setSyncStatus("synced");
      setSyncMessage(`Embed ${actionLabel} successfully on Notion page.`);

      if (syncStatusTimerRef.current) {
        clearTimeout(syncStatusTimerRef.current);
      }
      syncStatusTimerRef.current = setTimeout(
        () => setSyncStatus("idle"),
        NOTION_READER_SYNC_STATUS_RESET_MS
      );
    } catch {
      setSyncStatus("error");
      setSyncMessage("Error syncing embed to Notion.");
    }
  };

  return {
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
  };
}
