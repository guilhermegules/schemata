"use client";

import { Search, Smile, X } from "lucide-react";
import type React from "react";
import { DEFAULT_EMOJI_ICON, EMOJI_CATEGORIES, type EmojiItem } from "@/constants/emoji-picker";

export interface EmojiPickerViewProps {
  value: string;
  disabled?: boolean;
  isOpen: boolean;
  search: string;
  selectedCategory: string;
  inputId: string;
  filteredEmojis: EmojiItem[];
  onToggleOpen: () => void;
  onClose: () => void;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onSelectCategory: (category: string) => void;
  onSelectEmoji: (emoji: string) => void;
  onDirectInputChange: (value: string) => void;
}

export function EmojiPickerView({
  value,
  disabled,
  isOpen,
  search,
  selectedCategory,
  inputId,
  filteredEmojis,
  onToggleOpen,
  onClose,
  onSearchChange,
  onClearSearch,
  onSelectCategory,
  onSelectEmoji,
  onDirectInputChange,
}: EmojiPickerViewProps): React.JSX.Element {
  const displayValue = value || DEFAULT_EMOJI_ICON;

  return (
    <div className="relative inline-block">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={onToggleOpen}
          className="h-12 w-12 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-2xl hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 transition shadow-sm"
          title="Click to select emoji icon"
          aria-label={`Select icon, currently ${displayValue}`}
          aria-expanded={isOpen}
        >
          {displayValue}
        </button>

        <div className="flex flex-col">
          <button
            type="button"
            disabled={disabled}
            onClick={onToggleOpen}
            className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 text-left flex items-center gap-1.5"
          >
            <Smile className="h-3.5 w-3.5" />
            <span>{isOpen ? "Close selector" : "Choose emoji icon"}</span>
          </button>
          <span className="text-[11px] text-zinc-400">Click icon to open searchable selector</span>
        </div>
      </div>

      {isOpen && (
        <section
          aria-label="Emoji Picker"
          className="absolute left-0 mt-2 z-50 w-72 sm:w-80 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 shadow-xl"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Select Page Icon
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              aria-label="Close emoji picker"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search emoji (e.g. rocket, lock)..."
              className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 pl-8 pr-7 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
            {search && (
              <button
                type="button"
                onClick={onClearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Clear emoji search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 mb-2 scrollbar-none text-[11px]">
            {EMOJI_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-2 py-0.5 rounded-full whitespace-nowrap transition ${
                  selectedCategory === cat.id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-medium"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="max-h-48 overflow-y-auto grid grid-cols-7 sm:grid-cols-8 gap-1 p-1 rounded-md border border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/40 mb-2">
            {filteredEmojis.length === 0 ? (
              <div className="col-span-full py-6 text-center text-xs text-zinc-400">
                No emojis found matching &ldquo;{search}&rdquo;
              </div>
            ) : (
              filteredEmojis.map((item) => (
                <button
                  key={`${item.emoji}-${item.name}`}
                  type="button"
                  onClick={() => onSelectEmoji(item.emoji)}
                  className={`h-8 w-8 rounded-md flex items-center justify-center text-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 transition ${
                    value === item.emoji ? "bg-zinc-200 dark:bg-zinc-700 ring-1 ring-zinc-400" : ""
                  }`}
                  title={item.name}
                >
                  {item.emoji}
                </button>
              ))
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            <label htmlFor={inputId} className="text-[11px] text-zinc-500">
              Or type/paste:
            </label>
            <input
              id={inputId}
              type="text"
              maxLength={4}
              value={value}
              onChange={(e) => onDirectInputChange(e.target.value)}
              className="w-16 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-0.5 text-center text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              placeholder="emoji"
            />
          </div>
        </section>
      )}
    </div>
  );
}
