import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useNotionMarkdownEditor } from "@/hooks/useNotionMarkdownEditor";
import type {
  UseNotionMarkdownEditorParams,
  UseNotionMarkdownEditorResult,
} from "@/types/notion-markdown-editor";

interface HookHarnessProps {
  params: UseNotionMarkdownEditorParams;
  onCapture: (result: UseNotionMarkdownEditorResult) => void;
}

function HookHarness({ params, onCapture }: HookHarnessProps): React.JSX.Element {
  onCapture(useNotionMarkdownEditor(params));
  return React.createElement("div");
}

function renderHookInitialState(
  params: UseNotionMarkdownEditorParams
): UseNotionMarkdownEditorResult {
  let captured: UseNotionMarkdownEditorResult | undefined;

  ReactDOMServer.renderToString(
    React.createElement(HookHarness, {
      params,
      onCapture: (result) => {
        captured = result;
      },
    })
  );

  if (!captured) {
    throw new Error("Expected useNotionMarkdownEditor to return state");
  }

  return captured;
}

describe("useNotionMarkdownEditor", () => {
  it("test_should_initialize_in_rich_mode_with_initial_markdown", () => {
    const state = renderHookInitialState({
      initialMarkdown: "# Initial Heading",
      onChange: () => {},
      placeholder: "Write notes...",
    });

    expect(state.isRawMode).toBe(false);
    expect(state.rawMarkdown).toBe("# Initial Heading");
    expect(state.editor).toBeNull();
  });
});
