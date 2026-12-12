import type { ThemePreference } from "@/lib/UseTheme";

export const THEME_STORAGE_KEY = "schemata_theme_preference";

export const THEME_LABELS: Record<ThemePreference, string> = {
  system: "🖥️ System",
  dark: "🌙 Dark",
  light: "☀️ Light",
};
