"use client";

import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect, useState } from "react";
import { DEFAULT_PAGE_ICON } from "@/constants/dashboard";
import {
  createNotionPageRequest,
  updateDashboardSettingsRequest,
} from "@/services/dashboard-api-service";
import type { DashboardPageItem, DashboardSettings } from "@/types/dashboard";
import { type DashboardSortOption, sortDashboardPages } from "@/utils/dashboard-sort";

export interface UseDashboardParams {
  initialPages: DashboardPageItem[];
  initialSettings: DashboardSettings;
}

export interface UseDashboardResult {
  pages: DashboardPageItem[];
  displayedPages: DashboardPageItem[];
  visiblePageIds: string[] | null;
  searchQuery: string;
  sortOption: DashboardSortOption;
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
  setSortOption: (value: DashboardSortOption) => void;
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
  const [sortOption, setSortOption] = useState<DashboardSortOption>("date-desc");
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
  const displayedPages = sortDashboardPages(
    pages.filter((page) => {
      const matchesVisibility = visiblePageIds === null || visiblePageIds.includes(page.id);
      const matchesSearch =
        normalizedQuery === "" ||
        page.title.toLowerCase().includes(normalizedQuery) ||
        Boolean(page.icon?.includes(searchQuery.trim()));
      return matchesVisibility && matchesSearch;
    }),
    sortOption
  );

  async function handleCreatePage(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsCreating(true);
    setCreateError(null);

    try {
      const data = await createNotionPageRequest({
        title: newTitle.trim(),
        icon: newIcon,
      });
      setPages((prev) => [data.page, ...prev]);

      if (visiblePageIds !== null) {
        const updatedVisibility = [data.page.id, ...visiblePageIds];
        setVisiblePageIds(updatedVisibility);
        await updateDashboardSettingsRequest(updatedVisibility);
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
      await updateDashboardSettingsRequest(modalVisibleIds);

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
    sortOption,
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
    setSortOption,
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
