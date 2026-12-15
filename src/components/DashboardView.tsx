"use client";

import {
  ArrowUpDown,
  Check,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type React from "react";
import { EmojiPicker } from "@/components/EmojiPicker";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import {
  DASHBOARD_DATE_FORMAT_OPTIONS,
  DASHBOARD_DATE_LOCALE,
  DEFAULT_PAGE_ICON,
} from "@/constants/dashboard";
import type { SessionUser } from "@/types/auth";
import type { DashboardPageItem } from "@/types/dashboard";
import type { DashboardSortOption } from "@/utils/dashboard-sort";

export interface DashboardViewProps {
  user?: SessionUser | null;
  pages: DashboardPageItem[];
  displayedPages: DashboardPageItem[];
  visiblePageIds: string[] | null;
  searchQuery: string;
  sortOption?: DashboardSortOption;
  isCreateModalOpen: boolean;
  isSettingsModalOpen: boolean;
  newTitle: string;
  newIcon: string;
  isCreating: boolean;
  createError: string | null;
  modalVisibleIds: string[];
  isSavingSettings: boolean;
  settingsError: string | null;
  onSearchQueryChange: (value: string) => void;
  onSortOptionChange?: (value: DashboardSortOption) => void;
  onOpenCreateModal: () => void;
  onCloseCreateModal: () => void;
  onNewTitleChange: (value: string) => void;
  onNewIconChange: (value: string) => void;
  onCreatePage: (e: React.FormEvent<HTMLFormElement>) => void;
  onOpenSettingsModal: () => void;
  onCloseSettingsModal: () => void;
  onToggleModalPageId: (id: string) => void;
  onSelectAllPages: () => void;
  onDeselectAllPages: () => void;
  onSaveSettings: () => void;
}

function formatLastEditedTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return date.toLocaleDateString(DASHBOARD_DATE_LOCALE, DASHBOARD_DATE_FORMAT_OPTIONS);
}

export function DashboardView({
  user,
  pages,
  displayedPages,
  visiblePageIds,
  searchQuery,
  sortOption = "date-desc",
  isCreateModalOpen,
  isSettingsModalOpen,
  newTitle,
  newIcon,
  isCreating,
  createError,
  modalVisibleIds,
  isSavingSettings,
  settingsError,
  onSearchQueryChange,
  onSortOptionChange,
  onOpenCreateModal,
  onCloseCreateModal,
  onNewTitleChange,
  onNewIconChange,
  onCreatePage,
  onOpenSettingsModal,
  onCloseSettingsModal,
  onToggleModalPageId,
  onSelectAllPages,
  onDeselectAllPages,
  onSaveSettings,
}: DashboardViewProps): React.JSX.Element {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-50 dark:bg-zinc-950 p-6 sm:p-8">
      <div className="mx-auto flex h-full w-full max-w-5xl min-h-0 flex-col">
        <header className="mb-8 flex flex-shrink-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-200 dark:border-zinc-800 pb-5">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="Schemata logo"
              width={40}
              height={40}
              priority
              className="h-10 w-10 flex-shrink-0 object-contain dark:invert"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                Schemata
              </h1>
              <p className="text-sm text-zinc-500">
                Personal Architecture Documentation &amp; Diagram Studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenSettingsModal}
              className="inline-flex items-center gap-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
              aria-label="Manage Visible Pages"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Visibility</span>
            </button>

            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-white dark:text-zinc-900 shadow-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
              aria-label="New Notion Page"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Page</span>
            </button>

            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </header>

        <section className="mb-6 flex flex-shrink-0 flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search Notion architecture pages..."
              className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-8 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div className="relative inline-flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" />
              <select
                value={sortOption}
                onChange={(e) => onSortOptionChange?.(e.target.value as DashboardSortOption)}
                aria-label="Sort pages"
                className="appearance-none rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-8 pr-7 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400 transition cursor-pointer"
              >
                <option value="date-desc">Newest</option>
                <option value="date-asc">Oldest</option>
                <option value="title-asc">Aâ€“Z</option>
                <option value="title-desc">Zâ€“A</option>
              </select>
            </div>

            <div className="text-xs text-zinc-500">
              Showing{" "}
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {displayedPages.length}
              </span>{" "}
              of {pages.length} pages
            </div>
          </div>
        </section>

        <section className="flex-1 min-h-0 overflow-y-auto pr-1 pb-4">
          {displayedPages.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-800 p-12 text-center">
              <p className="text-sm text-zinc-500 mb-4">No matching Notion pages found.</p>
              {visiblePageIds !== null && visiblePageIds.length === 0 ? (
                <button
                  type="button"
                  onClick={onOpenSettingsModal}
                  className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
                >
                  Configure Visible Pages
                </button>
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange("")}
                  className="text-xs text-zinc-600 dark:text-zinc-400 underline hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Clear Search Filter
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayedPages.map((page) => {
                const hasDiagramFlag =
                  typeof page.hasExcalidrawData === "boolean"
                    ? page.hasExcalidrawData
                    : Boolean(page.diagramId);
                return (
                  <div
                    key={page.id}
                    className="flex flex-col justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm transition hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xl">{page.icon || DEFAULT_PAGE_ICON}</span>
                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {page.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {hasDiagramFlag ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 truncate max-w-full">
                            {page.diagramTitle || "Linked Excalidraw Diagram"}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-400">No diagram created yet</span>
                        )}
                      </div>
                      <p className="mt-2 text-[11px] text-zinc-400">
                        Edited {formatLastEditedTime(page.lastEditedTime)}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                      <Link
                        href={`/workspace/${page.id}`}
                        className="inline-flex items-center justify-center rounded-md bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
                      >
                        Open Workspace
                      </Link>

                      <div className="flex items-center gap-2">
                        {hasDiagramFlag && (
                          <Link
                            href={`/embed/${page.diagramId ?? page.id}`}
                            target="_blank"
                            className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 underline"
                          >
                            View Embed
                          </Link>
                        )}
                        <a
                          href={page.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                          title="Open in Notion"
                          aria-label={`Open ${page.title} in Notion`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {isCreateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-page-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="create-page-title"
                className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
              >
                Create Notion Architecture Page
              </h2>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={onCreatePage} className="space-y-4">
              <div>
                <label
                  htmlFor="page-title-input"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                >
                  Page Title
                </label>
                <input
                  id="page-title-input"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => onNewTitleChange(e.target.value)}
                  placeholder="e.g. Auth Service RFC"
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Page Icon
                </span>
                <EmojiPicker value={newIcon} onChange={onNewIconChange} disabled={isCreating} />
              </div>

              {createError && (
                <div className="rounded-md bg-red-50 dark:bg-red-950/50 p-2 text-xs text-red-600 dark:text-red-400">
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={onCloseCreateModal}
                  disabled={isCreating}
                  className="rounded-md px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || !newTitle.trim()}
                  className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-1.5 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition"
                >
                  {isCreating && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>{isCreating ? "Creating..." : "Create & Open"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isSettingsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-pages-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <h2
                id="manage-pages-title"
                className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
              >
                Manage Visible Notion Pages
              </h2>
              <button
                type="button"
                onClick={onCloseSettingsModal}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 mb-4">
              Select which pages from your Notion database appear on your homepage.
            </p>

            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800 mb-3 text-xs">
              <span className="text-zinc-500">
                {modalVisibleIds.length} of {pages.length} selected
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onSelectAllPages}
                  className="text-zinc-600 dark:text-zinc-400 hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={onDeselectAllPages}
                  className="text-zinc-600 dark:text-zinc-400 hover:underline"
                >
                  Deselect All
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1 mb-4">
              {pages.map((page) => {
                const isChecked = modalVisibleIds.includes(page.id);
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => onToggleModalPageId(page.id)}
                    className="w-full flex items-center justify-between p-2 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition text-left"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span>{page.icon || DEFAULT_PAGE_ICON}</span>
                      <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                        {page.title}
                      </span>
                    </div>
                    <div
                      className={`h-4 w-4 rounded flex items-center justify-center border transition ${
                        isChecked
                          ? "bg-zinc-900 border-zinc-900 dark:bg-zinc-100 dark:border-zinc-100 text-white dark:text-zinc-900"
                          : "border-zinc-300 dark:border-zinc-700"
                      }`}
                    >
                      {isChecked && <Check className="h-3 w-3" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {settingsError && (
              <div className="rounded-md bg-red-50 dark:bg-red-950/50 p-2 text-xs text-red-600 dark:text-red-400 mb-3">
                {settingsError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={onCloseSettingsModal}
                disabled={isSavingSettings}
                className="rounded-md px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onSaveSettings}
                disabled={isSavingSettings}
                className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-1.5 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition"
              >
                {isSavingSettings && <Loader2 className="h-3 w-3 animate-spin" />}
                <span>{isSavingSettings ? "Saving..." : "Save Preferences"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
