"use client";

import type React from "react";
import { NotionMarkdownEditorView } from "@/components/NotionMarkdownEditorView";
import { useNotionMarkdownEditor } from "@/hooks/useNotionMarkdownEditor";
import type { NotionMarkdownEditorProps } from "@/types/notion-markdown-editor";

export type { NotionMarkdownEditorProps };

const DEFAULT_PLACEHOLDER =
  "Write architecture notes in Markdown (# Heading, - List, [] Task, ```code)...";

export function NotionMarkdownEditor({
  initialMarkdown,
  onChange,
  placeholder = DEFAULT_PLACEHOLDER,
}: NotionMarkdownEditorProps): React.JSX.Element {
  const { editor, isRawMode, rawMarkdown, handleToggleMode, handleRawChange } =
    useNotionMarkdownEditor({
      initialMarkdown,
      onChange,
      placeholder,
    });

  return (
    <NotionMarkdownEditorView
      editor={editor}
      isRawMode={isRawMode}
      rawMarkdown={rawMarkdown}
      placeholder={placeholder}
      onToggleMode={handleToggleMode}
      onRawChange={handleRawChange}
    />
  );
}
