import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NotionReader } from "@/components/NotionReader";
import type { NotionPageDetail } from "@/types/notion";

const SAFE_SYNC_WARNING_COPY =
  "Some Notion blocks were truncated or unsupported in Markdown view. Safe sync is enabled to protect child pages and embeds.";

describe("NotionReader Component", () => {
  const basePage: NotionPageDetail["page"] = {
    id: "page-test",
    title: "System Spec Document",
    icon: "📄",
    lastEditedTime: "2026-11-20T12:00:00Z",
    url: "https://notion.so/page-test",
  };

  it("test_should_render_always_editable_title_input_and_markdown_editor", () => {
    const pageDetail: NotionPageDetail = {
      page: basePage,
      blocks: [],
      markdown: "# Overview\n\nPlatform architecture notes.",
    };

    const html = ReactDOMServer.renderToString(React.createElement(NotionReader, { pageDetail }));

    expect(html).toContain('aria-label="Notion Page Title"');
    expect(html).toContain('value="System Spec Document"');
    expect(html).toContain("schemata-md-editor");
    expect(html).toContain("Platform architecture notes.");
    expect(html).toContain('title="Toggle Raw Markdown"');
    expect(html).not.toContain("Add note:");
  });

  it("test_should_render_home_link_sync_embed_and_collapse_controls", () => {
    const pageDetail: NotionPageDetail = {
      page: basePage,
      blocks: [],
      markdown: "# Overview",
    };

    const html = ReactDOMServer.renderToString(
      React.createElement(NotionReader, {
        pageDetail,
        diagramId: "diag-42",
        onCollapse: () => {},
      })
    );

    expect(html).toContain('href="/"');
    expect(html).toContain("Home");
    expect(html).toContain('alt="Schemata logo"');
    expect(html).toContain("Sync Embed");
    expect(html).toContain('title="Hide Document Pane (Ctrl+\\)"');
  });

  it("test_should_fallback_to_blocks_to_markdown_when_markdown_field_is_absent", () => {
    const pageDetail: NotionPageDetail = {
      page: basePage,
      markdown: undefined,
      blocks: [
        { id: "b-todo", type: "to_do", content: "Verify schema migration", hasChildren: false },
        { id: "b-quote", type: "quote", content: "Design for failure.", hasChildren: false },
        { id: "b-callout", type: "callout", content: "Requires API key.", hasChildren: false },
        { id: "b-code", type: "code", content: "const ok = true;", hasChildren: false },
      ],
    };

    const html = ReactDOMServer.renderToString(React.createElement(NotionReader, { pageDetail }));

    expect(html).toContain("- [ ] Verify schema migration");
    expect(html).toContain("&gt; Design for failure.");
    expect(html).toContain("&gt; Requires API key.");
    expect(html).toContain("const ok = true;");
  });

  it("test_should_render_safe_sync_warning_banner_only_when_truncated_or_unknown_blocks_exist", () => {
    const truncatedDetail: NotionPageDetail = {
      page: basePage,
      blocks: [],
      markdown: "# Truncated",
      markdownTruncated: true,
    };
    const unknownBlocksDetail: NotionPageDetail = {
      page: basePage,
      blocks: [],
      markdown: "# Unknown blocks",
      unknownBlockIds: ["blk-1"],
    };
    const cleanDetail: NotionPageDetail = {
      page: basePage,
      blocks: [],
      markdown: "# Clean",
      markdownTruncated: false,
      unknownBlockIds: [],
    };

    const truncatedHtml = ReactDOMServer.renderToString(
      React.createElement(NotionReader, { pageDetail: truncatedDetail })
    );
    const unknownBlocksHtml = ReactDOMServer.renderToString(
      React.createElement(NotionReader, { pageDetail: unknownBlocksDetail })
    );
    const cleanHtml = ReactDOMServer.renderToString(
      React.createElement(NotionReader, { pageDetail: cleanDetail })
    );

    expect(truncatedHtml).toContain(SAFE_SYNC_WARNING_COPY);
    expect(unknownBlocksHtml).toContain(SAFE_SYNC_WARNING_COPY);
    expect(cleanHtml).not.toContain(SAFE_SYNC_WARNING_COPY);
  });
});
