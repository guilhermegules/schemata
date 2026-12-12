"use client";

import { THEME_LABELS } from "@/constants/theme";
import { useTheme } from "@/lib/UseTheme";

export interface UseThemeToggleResult {
  themeLabel: string;
  handleCycleTheme: () => void;
}

export function useThemeToggle(): UseThemeToggleResult {
  const { themePreference, cycleTheme } = useTheme();
  const themeLabel = THEME_LABELS[themePreference];

  return {
    themeLabel,
    handleCycleTheme: cycleTheme,
  };
}
