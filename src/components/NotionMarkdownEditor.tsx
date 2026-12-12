"use client";

import type React from "react";
import { NotionMarkdownEditorView } from "@/components/NotionMarkdownEditorView";
import { DEFAULT_MARKDOWN_EDITOR_PLACEHOLDER } from "@/constants/notion-markdown-editor";
import { useNotionMarkdownEditor } from "@/hooks/useNotionMarkdownEditor";
import type { NotionMarkdownEditorProps } from "@/types/notion-markdown-editor";

export type { NotionMarkdownEditorProps };

export function NotionMarkdownEditor({
  initialMarkdown,
  onChange,
  placeholder = DEFAULT_MARKDOWN_EDITOR_PLACEHOLDER,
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
