import type { DashboardSettings } from "@/types/dashboard";

declare global {
  var schemataDashboardSettings: DashboardSettings | undefined;
}

function getMemorySettings(): DashboardSettings {
  if (!globalThis.schemataDashboardSettings) {
    globalThis.schemataDashboardSettings = { visiblePageIds: null };
  }
  return globalThis.schemataDashboardSettings;
}

function setMemorySettings(settings: DashboardSettings): void {
  globalThis.schemataDashboardSettings = settings;
}

export async function getDashboardSettings(): Promise<DashboardSettings> {
  return getMemorySettings();
}

export async function updateDashboardSettings(
  settings: Partial<DashboardSettings>
): Promise<DashboardSettings> {
  const updated: DashboardSettings = {
    visiblePageIds: settings.visiblePageIds ?? null,
    updatedAt: new Date().toISOString(),
  };

  setMemorySettings(updated);
  return updated;
}

export function resetDashboardSettings(): void {
  setMemorySettings({ visiblePageIds: null });
}
