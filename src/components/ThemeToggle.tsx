"use client";

import type React from "react";
import { ThemeToggleView } from "@/components/ThemeToggleView";
import { useThemeToggle } from "@/hooks/useThemeToggle";

export function ThemeToggle(): React.JSX.Element {
  const { themeLabel, handleCycleTheme } = useThemeToggle();

  return <ThemeToggleView themeLabel={themeLabel} onCycleTheme={handleCycleTheme} />;
}
