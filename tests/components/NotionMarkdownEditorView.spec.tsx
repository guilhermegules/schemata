import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NotionMarkdownEditorView } from "@/components/NotionMarkdownEditorView";

describe("NotionMarkdownEditorView Presenter", () => {
  it("test_should_render_raw_markdown_textarea_and_rich_toggle_in_raw_mode", () => {
    const html = ReactDOMServer.renderToString(
      <NotionMarkdownEditorView
        editor={null}
        isRawMode
        rawMarkdown="# Raw Draft"
        placeholder="Write here..."
        onToggleMode={() => {}}
        onRawChange={() => {}}
      />
    );

    expect(html).toContain("Notion Markdown (v2)");
    expect(html).toContain('aria-label="Raw Markdown Editor"');
    expect(html).toContain("# Raw Draft");
    expect(html).toContain(">Rich<");
  });

  it("test_should_render_ssr_fallback_and_md_toggle_when_editor_is_not_mounted", () => {
    const html = ReactDOMServer.renderToString(
      <NotionMarkdownEditorView
        editor={null}
        isRawMode={false}
        rawMarkdown=""
        placeholder="Fallback prompt"
        onToggleMode={() => {}}
        onRawChange={() => {}}
      />
    );

    expect(html).toContain("schemata-md-editor");
    expect(html).toContain("Fallback prompt");
    expect(html).toContain(">MD<");
  });
});
