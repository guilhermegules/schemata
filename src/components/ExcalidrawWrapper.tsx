"use client";

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type React from "react";
import { ExcalidrawWrapperView } from "@/components/ExcalidrawWrapperView";
import { useExcalidrawWrapper } from "@/hooks/useExcalidrawWrapper";
import type { AppStatePersisted } from "@/types/diagram";

export interface ExcalidrawWrapperProps {
  diagramId: string;
  notionPageId?: string;
  initialElements?: readonly ExcalidrawElement[];
  initialAppState?: Partial<AppStatePersisted>;
  isReadOnly?: boolean;
  theme?: "light" | "dark";
}

export function ExcalidrawWrapper({
  diagramId,
  notionPageId,
  initialElements = [],
  initialAppState,
  isReadOnly = false,
  theme = "light",
}: ExcalidrawWrapperProps): React.JSX.Element {
  const { saveStatus, initialSanitizedState, handleChange } = useExcalidrawWrapper({
    diagramId,
    notionPageId,
    initialElements,
    initialAppState,
    isReadOnly,
  });

  return (
    <ExcalidrawWrapperView
      initialElements={initialElements}
      initialSanitizedState={initialSanitizedState}
      isReadOnly={isReadOnly}
      theme={theme}
      saveStatus={saveStatus}
      onChange={handleChange}
    />
  );
}
