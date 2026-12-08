"use client";

import { EditorContent } from "@tiptap/react";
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
import { Button, Textarea, ToolbarButton } from "@/components/ui";
import type { NotionMarkdownEditorViewProps } from "@/types/notion-markdown-editor";

export function NotionMarkdownEditorView({
  editor,
  isRawMode,
  rawMarkdown,
  placeholder,
  onToggleMode,
  onRawChange,
}: NotionMarkdownEditorViewProps): React.JSX.Element {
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

        <Button
          variant="outline"
          size="xs"
          title="Toggle Raw Markdown"
          onClick={onToggleMode}
          className="font-mono"
        >
          {isRawMode ? "Rich" : "MD"}
        </Button>
      </div>

      {isRawMode ? (
        <Textarea
          aria-label="Raw Markdown Editor"
          value={rawMarkdown}
          onChange={(event) => onRawChange(event.target.value)}
          placeholder={placeholder}
          className="min-h-[320px] resize-y font-mono"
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
