"use client";

import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Code2,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Quote,
  Strikethrough,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";

export interface NotionMarkdownEditorProps {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
}

interface ToolbarButtonProps {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolbarButton({
  label,
  active = false,
  onClick,
  children,
}: ToolbarButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`rounded p-1.5 transition-colors ${
        active
          ? "bg-zinc-200 text-zinc-900 dark:bg-zinc-700 dark:text-zinc-100"
          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      }`}
    >
      {children}
    </button>
  );
}

export function NotionMarkdownEditor({
  initialMarkdown,
  onChange,
  placeholder = "Write architecture notes in Markdown (# Heading, - List, [] Task, ```code)...",
}: NotionMarkdownEditorProps): React.JSX.Element {
  const [isRawMode, setIsRawMode] = useState(false);
  const [rawMarkdown, setRawMarkdown] = useState(initialMarkdown);
  const lastEmittedRef = useRef(initialMarkdown);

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
      onChange(nextMarkdown);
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

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-zinc-200 pb-2 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-0.5">
          {isRawMode ? (
            <span className="px-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              Notion Markdown (v2)
            </span>
          ) : editor ? (
            <>
              <ToolbarButton
                label="Heading 1"
                active={editor.isActive("heading", { level: 1 })}
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              >
                <Heading1 className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Heading 2"
                active={editor.isActive("heading", { level: 2 })}
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              >
                <Heading2 className="h-3.5 w-3.5" />
              </ToolbarButton>

              <span className="mx-1 h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

              <ToolbarButton
                label="Bold"
                active={editor.isActive("bold")}
                onClick={() => editor.chain().focus().toggleBold().run()}
              >
                <Bold className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Italic"
                active={editor.isActive("italic")}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              >
                <Italic className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Strikethrough"
                active={editor.isActive("strike")}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              >
                <Strikethrough className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Inline Code"
                active={editor.isActive("code")}
                onClick={() => editor.chain().focus().toggleCode().run()}
              >
                <Code className="h-3.5 w-3.5" />
              </ToolbarButton>

              <span className="mx-1 h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

              <ToolbarButton
                label="Bullet List"
                active={editor.isActive("bulletList")}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              >
                <List className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Numbered List"
                active={editor.isActive("orderedList")}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Task List"
                active={editor.isActive("taskList")}
                onClick={() => editor.chain().focus().toggleTaskList().run()}
              >
                <ListTodo className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Quote"
                active={editor.isActive("blockquote")}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
              >
                <Quote className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Code Block"
                active={editor.isActive("codeBlock")}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              >
                <Code2 className="h-3.5 w-3.5" />
              </ToolbarButton>
              <ToolbarButton
                label="Divider"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
              >
                <Minus className="h-3.5 w-3.5" />
              </ToolbarButton>
            </>
          ) : null}
        </div>

        <button
          type="button"
          title="Toggle Raw Markdown"
          onClick={handleToggleMode}
          className="rounded border border-zinc-200 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          {isRawMode ? "Rich" : "MD"}
        </button>
      </div>

      {isRawMode ? (
        <textarea
          aria-label="Raw Markdown Editor"
          value={rawMarkdown}
          onChange={(event) => handleRawChange(event.target.value)}
          placeholder={placeholder}
          className="min-h-[320px] w-full resize-y rounded-md border border-zinc-200 bg-zinc-50 p-3 font-mono text-sm leading-relaxed text-zinc-800 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-zinc-600"
        />
      ) : editor ? (
        <EditorContent editor={editor} className="schemata-md-editor" />
      ) : (
        <div className="schemata-md-editor whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {rawMarkdown || placeholder}
        </div>
      )}
    </div>
  );
}
