"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_SPLIT_RATIO,
  MAX_SPLIT_RATIO,
  MIN_SPLIT_RATIO,
} from "@/constants/workspace-layout";
import { type ResolvedTheme, useTheme } from "@/lib/UseTheme";

export interface UseWorkspaceLayoutResult {
  splitRatio: number;
  isSidebarCollapsed: boolean;
  resolvedTheme: ResolvedTheme;
  handleExpandSidebar: () => void;
  handleCollapseSidebar: () => void;
  handleStartDragging: () => void;
}

export function useWorkspaceLayout(): UseWorkspaceLayoutResult {
  const [splitRatio, setSplitRatio] = useState<number>(DEFAULT_SPLIT_RATIO);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "\\") {
        e.preventDefault();
        setIsSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const newRatio = (moveEvent.clientX / window.innerWidth) * 100;
      if (newRatio >= MIN_SPLIT_RATIO && newRatio <= MAX_SPLIT_RATIO) {
        setSplitRatio(newRatio);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging]);

  return {
    splitRatio,
    isSidebarCollapsed,
    resolvedTheme,
    handleExpandSidebar: () => setIsSidebarCollapsed(false),
    handleCollapseSidebar: () => setIsSidebarCollapsed(true),
    handleStartDragging: () => setIsDragging(true),
  };
}
