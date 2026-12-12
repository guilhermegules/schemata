import { Firestore } from "@google-cloud/firestore";
import type { DashboardSettings } from "@/types/dashboard";
import { isRecord, isStringArray } from "@/utils/type-guards";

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

function parseDashboardSettings(data: unknown): DashboardSettings {
  if (!isRecord(data)) {
    return { visiblePageIds: null };
  }

  return {
    visiblePageIds: isStringArray(data.visiblePageIds) ? data.visiblePageIds : null,
    ...(typeof data.updatedAt === "string" ? { updatedAt: data.updatedAt } : {}),
  };
}

function getFirestoreClient(): Firestore | null {
  if (process.env.GCP_PROJECT_ID || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    try {
      return new Firestore({
        projectId: process.env.GCP_PROJECT_ID,
      });
    } catch {
      return null;
    }
  }
  return null;
}

export async function getDashboardSettings(): Promise<DashboardSettings> {
  const firestore = getFirestoreClient();
  if (firestore && process.env.NODE_ENV === "production") {
    const snap = await firestore.collection("settings").doc("dashboard").get();
    if (!snap.exists) {
      return { visiblePageIds: null };
    }
    return parseDashboardSettings(snap.data());
  }
  return getMemorySettings();
}

export async function updateDashboardSettings(
  settings: Partial<DashboardSettings>
): Promise<DashboardSettings> {
  const updated: DashboardSettings = {
    visiblePageIds: settings.visiblePageIds ?? null,
    updatedAt: new Date().toISOString(),
  };

  const firestore = getFirestoreClient();
  if (firestore && process.env.NODE_ENV === "production") {
    await firestore.collection("settings").doc("dashboard").set(updated, { merge: true });
    return updated;
  }

  setMemorySettings(updated);
  return updated;
}

export function resetDashboardSettings(): void {
  setMemorySettings({ visiblePageIds: null });
}
