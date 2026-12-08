"use client";

import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import { Markdown } from "@tiptap/markdown";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import type {
  UseNotionMarkdownEditorParams,
  UseNotionMarkdownEditorResult,
} from "@/types/notion-markdown-editor";

export function useNotionMarkdownEditor({
  initialMarkdown,
  onChange,
  placeholder,
}: UseNotionMarkdownEditorParams): UseNotionMarkdownEditorResult {
  const [isRawMode, setIsRawMode] = useState(false);
  const [rawMarkdown, setRawMarkdown] = useState(initialMarkdown);
  const lastEmittedRef = useRef(initialMarkdown);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: true,
          autolink: true,
          HTMLAttributes: {
            rel: "noopener noreferrer",
            target: "_blank",
          },
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder }),
      Markdown.configure({ indentation: { style: "space", size: 2 } }),
    ],
    content: initialMarkdown,
    contentType: "markdown",
    onUpdate: ({ editor: activeEditor }) => {
      const nextMarkdown = activeEditor.getMarkdown();
      lastEmittedRef.current = nextMarkdown;
      setRawMarkdown(nextMarkdown);
      onChangeRef.current(nextMarkdown);
    },
  });

  useEffect(() => {
    if (initialMarkdown === lastEmittedRef.current) {
      return;
    }
    lastEmittedRef.current = initialMarkdown;
    setRawMarkdown(initialMarkdown);
    if (editor) {
      editor.commands.setContent(initialMarkdown, { contentType: "markdown" });
    }
  }, [editor, initialMarkdown]);

  const handleToggleMode = (): void => {
    if (isRawMode && editor) {
      editor.commands.setContent(rawMarkdown, { contentType: "markdown" });
    } else if (!isRawMode && editor) {
      setRawMarkdown(editor.getMarkdown());
    }
    setIsRawMode((prev) => !prev);
  };

  const handleRawChange = (value: string): void => {
    setRawMarkdown(value);
    lastEmittedRef.current = value;
    onChange(value);
  };

  return {
    editor,
    isRawMode,
    rawMarkdown,
    handleToggleMode,
    handleRawChange,
  };
}
