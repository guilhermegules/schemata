"use client";

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  EXCALIDRAW_AUTOSAVE_DEBOUNCE_MS,
  EXCALIDRAW_SAVED_STATUS_RESET_MS,
} from "@/constants/excalidraw";
import { sanitizeAppState } from "@/lib/sanitizer";
import type { AppStatePersisted } from "@/types/diagram";

export type ExcalidrawSaveStatus = "idle" | "saving" | "saved" | "error";

export interface UseExcalidrawWrapperParams {
  diagramId: string;
  notionPageId?: string;
  initialElements?: readonly ExcalidrawElement[];
  initialAppState?: Partial<AppStatePersisted>;
  isReadOnly?: boolean;
}

export interface UseExcalidrawWrapperResult {
  saveStatus: ExcalidrawSaveStatus;
  initialSanitizedState: AppStatePersisted;
  handleChange: (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles
  ) => void;
}

export function useExcalidrawWrapper({
  diagramId,
  notionPageId,
  initialElements = [],
  initialAppState,
  isReadOnly = false,
}: UseExcalidrawWrapperParams): UseExcalidrawWrapperResult {
  const [saveStatus, setSaveStatus] = useState<ExcalidrawSaveStatus>("idle");
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const latestDataRef = useRef<{
    elements: readonly ExcalidrawElement[];
    appState: Partial<AppState> | Partial<AppStatePersisted>;
  }>({
    elements: initialElements,
    appState: initialAppState ?? {},
  });
  const initialSanitizedState = sanitizeAppState(initialAppState);
  const lastSavedSnapshotRef = useRef<string>(
    JSON.stringify({
      elements: initialElements.filter((el) => !el.isDeleted),
      appState: initialSanitizedState,
    })
  );
  const hasPendingChangesRef = useRef<boolean>(false);

  const saveDiagram = useCallback(
    async (elements: readonly ExcalidrawElement[], appState: Partial<AppState>) => {
      if (isReadOnly) return;
      setSaveStatus("saving");

      const sanitizedState = sanitizeAppState(appState);
      const payload = {
        ...(notionPageId ? { notionPageId } : {}),
        elements,
        appState: sanitizedState,
      };

      try {
        const res = await fetch(`/api/diagrams/${diagramId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          throw new Error("Failed to save diagram");
        }

        hasPendingChangesRef.current = false;
        lastSavedSnapshotRef.current = JSON.stringify({
          elements: elements.filter((el) => !el.isDeleted),
          appState: sanitizedState,
        });
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), EXCALIDRAW_SAVED_STATUS_RESET_MS);
      } catch {
        setSaveStatus("error");
      }
    },
    [diagramId, isReadOnly, notionPageId]
  );

  const flushViaBeacon = useCallback(() => {
    if (!hasPendingChangesRef.current || isReadOnly) return;
    const { elements, appState } = latestDataRef.current;
    const sanitizedState = sanitizeAppState(appState);
    const payload = JSON.stringify({
      ...(notionPageId ? { notionPageId } : {}),
      elements,
      appState: sanitizedState,
    });

    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon(`/api/diagrams/${diagramId}`, blob);
    hasPendingChangesRef.current = false;
  }, [diagramId, isReadOnly, notionPageId]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushViaBeacon();
      }
    };

    const handleBeforeUnload = () => {
      flushViaBeacon();
    };

    window.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [flushViaBeacon]);

  const handleChange = (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    _files: BinaryFiles
  ) => {
    if (isReadOnly) return;

    const sanitizedState = sanitizeAppState(appState);
    const nextSnapshot = JSON.stringify({
      elements: elements.filter((el) => !el.isDeleted),
      appState: sanitizedState,
    });
    if (nextSnapshot === lastSavedSnapshotRef.current) {
      return;
    }

    latestDataRef.current = { elements, appState };
    hasPendingChangesRef.current = true;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      void saveDiagram(elements, appState);
    }, EXCALIDRAW_AUTOSAVE_DEBOUNCE_MS);
  };

  return {
    saveStatus,
    initialSanitizedState,
    handleChange,
  };
}
