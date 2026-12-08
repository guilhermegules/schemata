import type { Editor } from "@tiptap/react";

export interface NotionMarkdownEditorProps {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
}

export interface UseNotionMarkdownEditorParams {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  placeholder: string;
}

export interface UseNotionMarkdownEditorResult {
  editor: Editor | null;
  isRawMode: boolean;
  rawMarkdown: string;
  handleToggleMode: () => void;
  handleRawChange: (value: string) => void;
}

export interface NotionMarkdownEditorViewProps {
  editor: Editor | null;
  isRawMode: boolean;
  rawMarkdown: string;
  placeholder: string;
  onToggleMode: () => void;
  onRawChange: (value: string) => void;
}
