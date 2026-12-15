"use client";

import type React from "react";
import { DashboardView } from "@/components/DashboardView";
import { useDashboard } from "@/hooks/useDashboard";
import type { SessionUser } from "@/types/auth";
import type { DashboardPageItem, DashboardSettings } from "@/types/dashboard";

export interface DashboardProps {
  initialPages: DashboardPageItem[];
  initialSettings: DashboardSettings;
  user?: SessionUser | null;
}

export function Dashboard({
  initialPages,
  initialSettings,
  user,
}: DashboardProps): React.JSX.Element {
  const {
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
    openCreateModal,
    closeCreateModal,
    setNewTitle,
    setNewIcon,
    handleCreatePage,
    openSettingsModal,
    closeSettingsModal,
    toggleModalPageId,
    selectAllPages,
    deselectAllPages,
    handleSaveSettings,
  } = useDashboard({ initialPages, initialSettings });

  return (
    <DashboardView
      user={user}
      pages={pages}
      displayedPages={displayedPages}
      visiblePageIds={visiblePageIds}
      searchQuery={searchQuery}
      sortOption={sortOption}
      isCreateModalOpen={isCreateModalOpen}
      isSettingsModalOpen={isSettingsModalOpen}
      newTitle={newTitle}
      newIcon={newIcon}
      isCreating={isCreating}
      createError={createError}
      modalVisibleIds={modalVisibleIds}
      isSavingSettings={isSavingSettings}
      settingsError={settingsError}
      onSearchQueryChange={setSearchQuery}
      onSortOptionChange={setSortOption}
      onOpenCreateModal={openCreateModal}
      onCloseCreateModal={closeCreateModal}
      onNewTitleChange={setNewTitle}
      onNewIconChange={setNewIcon}
      onCreatePage={(e) => {
        void handleCreatePage(e);
      }}
      onOpenSettingsModal={openSettingsModal}
      onCloseSettingsModal={closeSettingsModal}
      onToggleModalPageId={toggleModalPageId}
      onSelectAllPages={selectAllPages}
      onDeselectAllPages={deselectAllPages}
      onSaveSettings={() => {
        void handleSaveSettings();
      }}
    />
  );
}
