"use client";

import type React from "react";
import { EmojiPickerView } from "@/components/EmojiPickerView";
import { useEmojiPicker } from "@/hooks/useEmojiPicker";

export { EMOJI_CATALOG, type EmojiItem } from "@/constants/emoji-picker";

export interface EmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
  disabled?: boolean;
}

export function EmojiPicker({ value, onChange, disabled }: EmojiPickerProps): React.JSX.Element {
  const {
    isOpen,
    search,
    selectedCategory,
    inputId,
    filteredEmojis,
    handleToggleOpen,
    handleClose,
    handleSearchChange,
    handleClearSearch,
    handleSelectCategory,
    handleSelectEmoji,
  } = useEmojiPicker({ onChange });

  return (
    <EmojiPickerView
      value={value}
      disabled={disabled}
      isOpen={isOpen}
      search={search}
      selectedCategory={selectedCategory}
      inputId={inputId}
      filteredEmojis={filteredEmojis}
      onToggleOpen={handleToggleOpen}
      onClose={handleClose}
      onSearchChange={handleSearchChange}
      onClearSearch={handleClearSearch}
      onSelectCategory={handleSelectCategory}
      onSelectEmoji={handleSelectEmoji}
      onDirectInputChange={onChange}
    />
  );
}
