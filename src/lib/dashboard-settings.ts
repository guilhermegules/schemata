import { Firestore } from "@google-cloud/firestore";
import type { DashboardSettings } from "@/types/dashboard";

const globalForSettings = globalThis as unknown as {
  schemataDashboardSettings?: DashboardSettings;
};

function getMemorySettings(): DashboardSettings {
  if (!globalForSettings.schemataDashboardSettings) {
    globalForSettings.schemataDashboardSettings = { visiblePageIds: null };
  }
  return globalForSettings.schemataDashboardSettings;
}

function setMemorySettings(settings: DashboardSettings): void {
  globalForSettings.schemataDashboardSettings = settings;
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
    return snap.data() as DashboardSettings;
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
