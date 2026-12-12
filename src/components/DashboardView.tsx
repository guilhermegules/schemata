"use client";

import { Check, ExternalLink, Loader2, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect, useState } from "react";
import { EmojiPicker } from "@/components/EmojiPicker";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import type { SessionUser } from "@/types/auth";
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

interface DashboardViewProps {
  initialPages: DashboardPageItem[];
  initialSettings: DashboardSettings;
  user?: SessionUser | null;
}

function formatLastEditedTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DashboardView({
  initialPages,
  initialSettings,
  user,
}: DashboardViewProps): React.JSX.Element {
  const router = useRouter();
  const [pages, setPages] = useState<DashboardPageItem[]>(initialPages);
  const [visiblePageIds, setVisiblePageIds] = useState<string[] | null>(
    initialSettings.visiblePageIds
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newIcon, setNewIcon] = useState("📄");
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
      setNewIcon("📄");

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

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 p-6 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-200 dark:border-zinc-800 pb-5">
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
              onClick={openSettingsModal}
              className="inline-flex items-center gap-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
              aria-label="Manage Visible Pages"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Visibility</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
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

        <section className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Notion architecture pages..."
              className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-8 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="text-xs text-zinc-500">
            Showing{" "}
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              {displayedPages.length}
            </span>{" "}
            of {pages.length} pages
          </div>
        </section>

        <section>
          {displayedPages.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-800 p-12 text-center">
              <p className="text-sm text-zinc-500 mb-4">No matching Notion pages found.</p>
              {visiblePageIds !== null && visiblePageIds.length === 0 ? (
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
                >
                  Configure Visible Pages
                </button>
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs text-zinc-600 dark:text-zinc-400 underline hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Clear Search Filter
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayedPages.map((page) => (
                <div
                  key={page.id}
                  className="flex flex-col justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">{page.icon || "📄"}</span>
                      <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {page.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {page.diagramId ? (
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
                      {page.diagramId && (
                        <Link
                          href={`/embed/${page.diagramId}`}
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
              ))}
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
                onClick={() => setIsCreateModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePage} className="space-y-4">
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
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Auth Service RFC"
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Page Icon
                </span>
                <EmojiPicker value={newIcon} onChange={setNewIcon} disabled={isCreating} />
              </div>

              {createError && (
                <div className="rounded-md bg-red-50 dark:bg-red-950/50 p-2 text-xs text-red-600 dark:text-red-400">
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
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
                onClick={() => setIsSettingsModalOpen(false)}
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
                  onClick={selectAllPages}
                  className="text-zinc-600 dark:text-zinc-400 hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={deselectAllPages}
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
                    onClick={() => toggleModalPageId(page.id)}
                    className="w-full flex items-center justify-between p-2 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition text-left"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span>{page.icon || "📄"}</span>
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
                onClick={() => setIsSettingsModalOpen(false)}
                disabled={isSavingSettings}
                className="rounded-md px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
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
