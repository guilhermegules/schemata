"use client";

import "@excalidraw/excalidraw/index.css";
import "@/lib/react-compat";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import dynamic from "next/dynamic";
import type React from "react";
import { ExcalidrawLoadingView } from "@/components/ExcalidrawLoadingView";
import type { ExcalidrawSaveStatus } from "@/hooks/useExcalidrawWrapper";
import { ensureReact19Compat } from "@/lib/react-compat";
import type { AppStatePersisted } from "@/types/diagram";

const Excalidraw = dynamic(
  async () => {
    ensureReact19Compat();
    const mod = await import("@excalidraw/excalidraw");
    return mod.Excalidraw;
  },
  {
    ssr: false,
    loading: () => <ExcalidrawLoadingView />,
  }
);

export interface ExcalidrawWrapperViewProps {
  initialElements: readonly ExcalidrawElement[];
  initialSanitizedState: AppStatePersisted;
  isReadOnly: boolean;
  theme: "light" | "dark";
  saveStatus: ExcalidrawSaveStatus;
  onChange: (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles
  ) => void;
}

export function ExcalidrawWrapperView({
  initialElements,
  initialSanitizedState,
  isReadOnly,
  theme,
  saveStatus,
  onChange,
}: ExcalidrawWrapperViewProps): React.JSX.Element {
  return (
    <div className="relative h-full w-full">
      {!isReadOnly && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2 rounded-md bg-white/90 dark:bg-zinc-800/90 px-2.5 py-1 text-xs shadow backdrop-blur-sm border border-zinc-200 dark:border-zinc-700">
          {saveStatus === "saving" && (
            <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              Saving...
            </span>
          )}
          {saveStatus === "saved" && (
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Saved
            </span>
          )}
          {saveStatus === "error" && (
            <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              Save error
            </span>
          )}
          {saveStatus === "idle" && (
            <span className="text-zinc-400 dark:text-zinc-500">Auto-save (2s)</span>
          )}
        </div>
      )}

      <Excalidraw
        initialData={{
          elements: initialElements,
          appState: {
            ...initialSanitizedState,
            gridSize: initialSanitizedState.gridSize ?? undefined,
          },
        }}
        onChange={onChange}
        theme={theme}
        viewModeEnabled={isReadOnly}
        zenModeEnabled={isReadOnly}
        gridModeEnabled={false}
      />
    </div>
  );
}
