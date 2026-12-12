"use client";

import { useId, useMemo, useState } from "react";
import { EMOJI_CATALOG, type EmojiItem } from "@/constants/emoji-picker";

export interface UseEmojiPickerParams {
  onChange: (emoji: string) => void;
}

export interface UseEmojiPickerResult {
  isOpen: boolean;
  search: string;
  selectedCategory: string;
  inputId: string;
  filteredEmojis: EmojiItem[];
  handleToggleOpen: () => void;
  handleClose: () => void;
  handleSearchChange: (value: string) => void;
  handleClearSearch: () => void;
  handleSelectCategory: (category: string) => void;
  handleSelectEmoji: (emoji: string) => void;
}

export function useEmojiPicker({ onChange }: UseEmojiPickerParams): UseEmojiPickerResult {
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

  const handleSelectEmoji = (emoji: string): void => {
    onChange(emoji);
    setIsOpen(false);
    setSearch("");
  };

  return {
    isOpen,
    search,
    selectedCategory,
    inputId,
    filteredEmojis,
    handleToggleOpen: () => setIsOpen((prev) => !prev),
    handleClose: () => setIsOpen(false),
    handleSearchChange: setSearch,
    handleClearSearch: () => setSearch(""),
    handleSelectCategory: setSelectedCategory,
    handleSelectEmoji,
  };
}
