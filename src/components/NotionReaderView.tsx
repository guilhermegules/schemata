"use client";

import { AlertTriangle, ArrowLeft, Check, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type React from "react";
import { NotionMarkdownEditor } from "@/components/NotionMarkdownEditor";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import type { NotionReaderViewProps } from "@/types/notion-reader";

export function NotionReaderView({
  pageIcon,
  title,
  markdown,
  saveStatus,
  hasWarning,
  syncStatus,
  syncMessage,
  canSync,
  onTitleChange,
  onMarkdownChange,
  onManualSave,
  onSyncToNotion,
  onCollapse,
  user,
}: NotionReaderViewProps): React.JSX.Element {
  return (
    <div className="flex h-full flex-col bg-zinc-50 dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-4 py-2.5 bg-white dark:bg-zinc-950 gap-2">
        <div className="flex items-center gap-2 overflow-hidden flex-1 min-w-0">
          <Link
            href="/"
            title="Back to Home"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 px-2 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex-shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <Image
              src="/logo.png"
              alt="Schemata logo"
              width={16}
              height={16}
              className="h-4 w-4 object-contain dark:invert"
            />
            <span className="hidden sm:inline">Home</span>
          </Link>
          <span className="text-lg flex-shrink-0">{pageIcon}</span>
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-label="Notion Page Title"
            placeholder="Page title..."
            className="text-sm font-semibold truncate text-zinc-900 dark:text-zinc-100 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800/70 focus:bg-zinc-100 dark:focus:bg-zinc-800 rounded px-2 py-0.5 border border-transparent focus:border-zinc-300 dark:focus:border-zinc-700 w-full focus:outline-none transition"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {saveStatus === "saving" && (
            <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 px-1.5">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Saving</span>
            </span>
          )}
          {saveStatus === "saved" && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 px-1.5">
              <Check className="h-3 w-3" />
              <span>Saved</span>
            </span>
          )}
          {saveStatus === "unsaved" && (
            <button
              type="button"
              onClick={onManualSave}
              className="px-2 py-1 text-xs font-medium rounded bg-emerald-600 hover:bg-emerald-700 text-white transition"
            >
              Save
            </button>
          )}
          {saveStatus === "error" && (
            <button
              type="button"
              onClick={onManualSave}
              className="px-2 py-1 text-xs font-medium rounded bg-red-600 hover:bg-red-700 text-white transition"
            >
              Retry
            </button>
          )}

          <ThemeToggle />
          <UserMenu user={user} />

          {canSync && (
            <button
              type="button"
              onClick={onSyncToNotion}
              disabled={syncStatus === "syncing"}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 px-2.5 py-1 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition"
            >
              {syncStatus === "syncing" ? "Syncing..." : "Sync Embed"}
            </button>
          )}

          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="Hide Document Pane (Ctrl+\)"
              className="p-1 rounded text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {hasWarning && (
        <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          <span>
            Some Notion blocks were truncated or unsupported in Markdown view. Safe sync is enabled
            to protect child pages and embeds.
          </span>
        </div>
      )}

      {syncMessage && (
        <div
          className={`px-4 py-2 text-xs font-medium ${
            syncStatus === "error"
              ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
          }`}
        >
          {syncMessage}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6">
        <NotionMarkdownEditor initialMarkdown={markdown} onChange={onMarkdownChange} />
      </div>
    </div>
  );
}
