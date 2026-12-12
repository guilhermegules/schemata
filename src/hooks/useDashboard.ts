"use client";

import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect, useState } from "react";
import { DEFAULT_PAGE_ICON } from "@/constants/dashboard";
import type { DashboardPageItem, DashboardSettings } from "@/types/dashboard";
import { isRecord } from "@/utils/type-guards";

function parseApiError(raw: unknown, fallback: string): string {
  if (isRecord(raw) && typeof raw.error === "string" && raw.error.length > 0) {
    return raw.error;
  }
  return fallback;
}

function parseCreatePageResponse(raw: unknown): {
  page: DashboardPageItem;
  diagramId?: string;
} | null {
  if (!isRecord(raw) || !isRecord(raw.page)) {
    return null;
  }
  const page = raw.page;
  if (
    typeof page.id !== "string" ||
    typeof page.title !== "string" ||
    typeof page.lastEditedTime !== "string" ||
    typeof page.url !== "string"
  ) {
    return null;
  }
  return {
    page: {
      id: page.id,
      title: page.title,
      icon: typeof page.icon === "string" ? page.icon : undefined,
      lastEditedTime: page.lastEditedTime,
      url: page.url,
      diagramId: typeof page.diagramId === "string" ? page.diagramId : undefined,
      diagramTitle: typeof page.diagramTitle === "string" ? page.diagramTitle : undefined,
    },
    diagramId: typeof raw.diagramId === "string" ? raw.diagramId : undefined,
  };
}

export interface UseDashboardParams {
  initialPages: DashboardPageItem[];
  initialSettings: DashboardSettings;
}

export interface UseDashboardResult {
  pages: DashboardPageItem[];
  displayedPages: DashboardPageItem[];
  visiblePageIds: string[] | null;
  searchQuery: string;
  isCreateModalOpen: boolean;
  isSettingsModalOpen: boolean;
  newTitle: string;
  newIcon: string;
  isCreating: boolean;
  createError: string | null;
  modalVisibleIds: string[];
  isSavingSettings: boolean;
  settingsError: string | null;
  setSearchQuery: (value: string) => void;
  openCreateModal: () => void;
  closeCreateModal: () => void;
  setNewTitle: (value: string) => void;
  setNewIcon: (value: string) => void;
  handleCreatePage: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
  openSettingsModal: () => void;
  closeSettingsModal: () => void;
  toggleModalPageId: (id: string) => void;
  selectAllPages: () => void;
  deselectAllPages: () => void;
  handleSaveSettings: () => Promise<void>;
}

export function useDashboard({
  initialPages,
  initialSettings,
}: UseDashboardParams): UseDashboardResult {
  const router = useRouter();
  const [pages, setPages] = useState<DashboardPageItem[]>(initialPages);
  const [visiblePageIds, setVisiblePageIds] = useState<string[] | null>(
    initialSettings.visiblePageIds
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newIcon, setNewIcon] = useState(DEFAULT_PAGE_ICON);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [modalVisibleIds, setModalVisibleIds] = useState<string[]>(
    initialSettings.visiblePageIds ?? initialPages.map((page) => page.id)
  );
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  useEffect(() => {
    setPages(initialPages);
  }, [initialPages]);

  useEffect(() => {
    setVisiblePageIds(initialSettings.visiblePageIds);
  }, [initialSettings.visiblePageIds]);

  useEffect(() => {
    const handleFocus = () => {
      router.refresh();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [router]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const displayedPages = pages.filter((page) => {
    const matchesVisibility = visiblePageIds === null || visiblePageIds.includes(page.id);
    const matchesSearch =
      normalizedQuery === "" ||
      page.title.toLowerCase().includes(normalizedQuery) ||
      Boolean(page.icon?.includes(searchQuery.trim()));
    return matchesVisibility && matchesSearch;
  });

  async function handleCreatePage(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsCreating(true);
    setCreateError(null);

    try {
      const res = await fetch("/api/notion/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          icon: newIcon,
        }),
      });

      if (!res.ok) {
        const errorBody: unknown = await res.json().catch(() => null);
        throw new Error(parseApiError(errorBody, "Failed to create page"));
      }

      const rawData: unknown = await res.json();
      const data = parseCreatePageResponse(rawData);
      if (!data) {
        throw new Error("Invalid response when creating page");
      }
      setPages((prev) => [data.page, ...prev]);

      if (visiblePageIds !== null) {
        const updatedVisibility = [data.page.id, ...visiblePageIds];
        setVisiblePageIds(updatedVisibility);
        await fetch("/api/dashboard/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visiblePageIds: updatedVisibility }),
        });
      }

      setIsCreateModalOpen(false);
      setNewTitle("");
      setNewIcon(DEFAULT_PAGE_ICON);

      router.push(`/workspace/${data.page.id}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Creation failed";
      setCreateError(message);
    } finally {
      setIsCreating(false);
    }
  }

  function openSettingsModal(): void {
    setModalVisibleIds(visiblePageIds ?? pages.map((page) => page.id));
    setSettingsError(null);
    setIsSettingsModalOpen(true);
  }

  function toggleModalPageId(id: string): void {
    setModalVisibleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function selectAllPages(): void {
    setModalVisibleIds(pages.map((page) => page.id));
  }

  function deselectAllPages(): void {
    setModalVisibleIds([]);
  }

  async function handleSaveSettings(): Promise<void> {
    setIsSavingSettings(true);
    setSettingsError(null);

    try {
      const res = await fetch("/api/dashboard/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visiblePageIds: modalVisibleIds }),
      });

      if (!res.ok) {
        const errorBody: unknown = await res.json().catch(() => null);
        throw new Error(parseApiError(errorBody, "Failed to save settings"));
      }

      setVisiblePageIds(modalVisibleIds);
      setIsSettingsModalOpen(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save settings";
      setSettingsError(message);
    } finally {
      setIsSavingSettings(false);
    }
  }

  return {
    pages,
    displayedPages,
    visiblePageIds,
    searchQuery,
    isCreateModalOpen,
    isSettingsModalOpen,
    newTitle,
    newIcon,
    isCreating,
    createError,
    modalVisibleIds,
    isSavingSettings,
    settingsError,
    setSearchQuery,
    openCreateModal: () => setIsCreateModalOpen(true),
    closeCreateModal: () => setIsCreateModalOpen(false),
    setNewTitle,
    setNewIcon,
    handleCreatePage,
    openSettingsModal,
    closeSettingsModal: () => setIsSettingsModalOpen(false),
    toggleModalPageId,
    selectAllPages,
    deselectAllPages,
    handleSaveSettings,
  };
}
