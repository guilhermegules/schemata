"use client";

import { Search, Smile, X } from "lucide-react";
import type React from "react";
import { useId, useMemo, useState } from "react";

export interface EmojiItem {
  emoji: string;
  name: string;
  category: "architecture" | "documents" | "symbols" | "smileys" | "objects";
}

export const EMOJI_CATALOG: EmojiItem[] = [
  { emoji: "📐", name: "architecture ruler design", category: "architecture" },
  { emoji: "🏗️", name: "construction build building", category: "architecture" },
  { emoji: "⚡", name: "fast bolt lightning electric", category: "architecture" },
  { emoji: "💻", name: "computer laptop dev code", category: "architecture" },
  { emoji: "🖥️", name: "desktop monitor screen", category: "architecture" },
  { emoji: "🗄️", name: "database storage files cabinet", category: "architecture" },
  { emoji: "⚙️", name: "settings gear config options", category: "architecture" },
  { emoji: "🔧", name: "wrench tool fix maintain", category: "architecture" },
  { emoji: "🛠️", name: "tools hammer wrench repair", category: "architecture" },
  { emoji: "🔌", name: "plugin plug api connect integration", category: "architecture" },
  { emoji: "📦", name: "package box module bundle artifact", category: "architecture" },
  { emoji: "🧩", name: "puzzle component piece addon", category: "architecture" },
  { emoji: "📡", name: "antenna stream wireless signal broadcast", category: "architecture" },
  { emoji: "🌐", name: "globe web network internet url", category: "architecture" },
  { emoji: "🔒", name: "lock security secret auth guard", category: "architecture" },
  { emoji: "🔑", name: "key access token credential secret", category: "architecture" },
  { emoji: "🛡️", name: "shield guard protect firewall", category: "architecture" },
  { emoji: "🚀", name: "rocket deploy launch ship release", category: "architecture" },
  { emoji: "💡", name: "idea bulb light insight tip", category: "architecture" },
  { emoji: "📊", name: "chart metrics stats analytics report", category: "architecture" },
  { emoji: "📈", name: "graph trend growth increase", category: "architecture" },
  { emoji: "🏷️", name: "tag label metadata version", category: "architecture" },
  { emoji: "🔍", name: "search find query inspect", category: "architecture" },
  { emoji: "🧪", name: "test experiment vial laboratory", category: "architecture" },
  { emoji: "🤖", name: "bot ai agent robot automation", category: "architecture" },
  { emoji: "🧠", name: "brain neural memory smart llm", category: "architecture" },
  { emoji: "💾", name: "disk floppy save backup", category: "architecture" },
  { emoji: "🧭", name: "compass guide navigation routing", category: "architecture" },
  { emoji: "📄", name: "document file page paper note", category: "documents" },
  { emoji: "📝", name: "note memo write edit rfc adr", category: "documents" },
  { emoji: "📋", name: "clipboard task checklist todo", category: "documents" },
  { emoji: "📁", name: "folder directory archive", category: "documents" },
  { emoji: "📂", name: "open folder directory files", category: "documents" },
  { emoji: "🗂️", name: "index cards dividers catalog", category: "documents" },
  { emoji: "📅", name: "date calendar schedule deadline", category: "documents" },
  { emoji: "📌", name: "pin pinned mark bookmark", category: "documents" },
  { emoji: "📎", name: "paperclip attach link attachment", category: "documents" },
  { emoji: "📖", name: "book open read documentation", category: "documents" },
  { emoji: "📚", name: "library books wiki knowledge", category: "documents" },
  { emoji: "🔖", name: "bookmark ribbon save favorite", category: "documents" },
  { emoji: "📜", name: "scroll policy spec rules", category: "documents" },
  { emoji: "✉️", name: "mail email message inbox", category: "documents" },
  { emoji: "✅", name: "check success green pass ok", category: "symbols" },
  { emoji: "❌", name: "cross failure error red reject", category: "symbols" },
  { emoji: "⚠️", name: "warning caution alert notice", category: "symbols" },
  { emoji: "❗", name: "exclamation important alert priority", category: "symbols" },
  { emoji: "❓", name: "question help faq unknown", category: "symbols" },
  { emoji: "🔔", name: "notification alert bell ring", category: "symbols" },
  { emoji: "🛑", name: "stop halt danger cancel", category: "symbols" },
  { emoji: "🚩", name: "flag milestone priority goal", category: "symbols" },
  { emoji: "🎯", name: "target goal objective milestone", category: "symbols" },
  { emoji: "🌟", name: "star favorite featured highlight", category: "symbols" },
  { emoji: "⭐", name: "star rating review bookmark", category: "symbols" },
  { emoji: "✨", name: "sparkle magic clean polish new", category: "symbols" },
  { emoji: "🔥", name: "fire hot urgent trending bug", category: "symbols" },
  { emoji: "🟢", name: "green circle live online active", category: "symbols" },
  { emoji: "🟡", name: "yellow circle pending waiting warning", category: "symbols" },
  { emoji: "🔴", name: "red circle offline down failed error", category: "symbols" },
  { emoji: "🎨", name: "art palette theme design colors", category: "symbols" },
  { emoji: "💬", name: "chat speech discussion comments", category: "symbols" },
  { emoji: "😀", name: "smile happy grin face", category: "smileys" },
  { emoji: "😎", name: "cool sunglasses shades slick", category: "smileys" },
  { emoji: "🤔", name: "think ponder hmm wondering", category: "smileys" },
  { emoji: "🧐", name: "monocle inspect audit review examine", category: "smileys" },
  { emoji: "🤓", name: "nerd glasses code geek", category: "smileys" },
  { emoji: "🥳", name: "party celebrate yay", category: "smileys" },
  { emoji: "🤯", name: "mind blown explode shock amazed", category: "smileys" },
  { emoji: "👍", name: "thumbs up like approve good", category: "smileys" },
  { emoji: "🤝", name: "handshake agreement deal partner", category: "smileys" },
  { emoji: "👤", name: "user person account profile", category: "smileys" },
  { emoji: "👥", name: "team users group members", category: "smileys" },
  { emoji: "🌍", name: "earth world global planet international", category: "objects" },
  { emoji: "☁️", name: "cloud serverless aws gcp azure", category: "objects" },
  { emoji: "☕", name: "coffee cup cafe break drink", category: "objects" },
  { emoji: "🌙", name: "moon night dark theme", category: "objects" },
  { emoji: "☀️", name: "sun day light theme bright", category: "objects" },
  { emoji: "🌈", name: "rainbow colors diversity spectrum", category: "objects" },
];

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "architecture", label: "Architecture" },
  { id: "documents", label: "Documents" },
  { id: "symbols", label: "Symbols" },
  { id: "smileys", label: "Smileys" },
  { id: "objects", label: "Objects" },
] as const;

export interface EmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
  disabled?: boolean;
}

export function EmojiPicker({ value, onChange, disabled }: EmojiPickerProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const inputId = useId();

  const filteredEmojis = useMemo(() => {
    const query = search.trim().toLowerCase();
    return EMOJI_CATALOG.filter((item) => {
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch =
        query === "" || item.emoji.includes(query) || item.name.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  function handleSelect(emoji: string) {
    onChange(emoji);
    setIsOpen(false);
    setSearch("");
  }

  return (
    <div className="relative inline-block">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          className="h-12 w-12 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-2xl hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 transition shadow-sm"
          title="Click to select emoji icon"
          aria-label={`Select icon, currently ${value || "📄"}`}
          aria-expanded={isOpen}
        >
          {value || "📄"}
        </button>

        <div className="flex flex-col">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen((prev) => !prev)}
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
              onClick={() => setIsOpen(false)}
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
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search emoji (e.g. rocket, lock)..."
              className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 pl-8 pr-7 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Clear emoji search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 mb-2 scrollbar-none text-[11px]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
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
                  onClick={() => handleSelect(item.emoji)}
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
              onChange={(e) => onChange(e.target.value)}
              className="w-16 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-0.5 text-center text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              placeholder="emoji"
            />
          </div>
        </section>
      )}
    </div>
  );
}
