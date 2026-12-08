import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useNotionReader } from "@/hooks/useNotionReader";
import type { NotionPageDetail } from "@/types/notion";
import type { UseNotionReaderParams, UseNotionReaderResult } from "@/types/notion-reader";

interface HarnessProps {
  params: UseNotionReaderParams;
  onCapture: (result: UseNotionReaderResult) => void;
}

function HookHarness({ params, onCapture }: HarnessProps): React.JSX.Element {
  onCapture(useNotionReader(params));
  return React.createElement("div");
}

function renderHookInitialState(params: UseNotionReaderParams): UseNotionReaderResult {
  let captured: UseNotionReaderResult | undefined;

  ReactDOMServer.renderToString(
    React.createElement(HookHarness, {
      params,
      onCapture: (result) => {
        captured = result;
      },
    })
  );

  if (!captured) {
    throw new Error("Expected useNotionReader to return state");
  }

  return captured;
}

describe("useNotionReader", () => {
  const basePage: NotionPageDetail["page"] = {
    id: "page-1",
    title: "Design Doc",
    icon: "📐",
    lastEditedTime: "2026-11-20T12:00:00Z",
    url: "https://notion.so/page-1",
  };

  it("test_should_initialize_state_from_page_detail_markdown", () => {
    const pageDetail: NotionPageDetail = {
      page: basePage,
      blocks: [],
      markdown: "# Hello World",
    };

    const state = renderHookInitialState({ pageDetail, diagramId: "diag-1" });

    expect(state.title).toBe("Design Doc");
    expect(state.markdown).toBe("# Hello World");
    expect(state.saveStatus).toBe("idle");
    expect(state.syncStatus).toBe("idle");
    expect(state.syncMessage).toBe("");
    expect(state.hasWarning).toBe(false);
  });

  it("test_should_derive_markdown_from_blocks_and_flag_warnings", () => {
    const pageDetail: NotionPageDetail = {
      page: basePage,
      markdown: undefined,
      markdownTruncated: true,
      blocks: [{ id: "b-1", type: "to_do", content: "Ship feature", hasChildren: false }],
    };

    const state = renderHookInitialState({ pageDetail });

    expect(state.markdown).toContain("- [ ] Ship feature");
    expect(state.hasWarning).toBe(true);
  });
});
