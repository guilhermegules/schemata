import fs from "node:fs";
import path from "node:path";
import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NotionMarkdownEditor } from "@/components/NotionMarkdownEditor";

describe("NotionMarkdownEditor", () => {
  it("test_should_render_ssr_markdown_fallback_and_raw_mode_toggle_button", () => {
    const initialMarkdown = "# Architecture\n\nSee https://schemata.dev";

    const html = ReactDOMServer.renderToString(
      React.createElement(NotionMarkdownEditor, {
        initialMarkdown,
        onChange: () => {},
      })
    );

    expect(html).toContain("schemata-md-editor");
    expect(html).toContain("# Architecture");
    expect(html).toContain("https://schemata.dev");
    expect(html).toContain('title="Toggle Raw Markdown"');
    expect(html).toContain(">MD<");
  });

  it("test_should_render_placeholder_when_initial_markdown_is_empty", () => {
    const initialMarkdown = "";
    const placeholder = "Custom empty prompt";

    const html = ReactDOMServer.renderToString(
      React.createElement(NotionMarkdownEditor, {
        initialMarkdown,
        placeholder,
        onChange: () => {},
      })
    );

    expect(html).toContain("Custom empty prompt");
  });

  it("test_should_define_blue_underlined_link_styles_for_light_and_dark_modes_in_globals_css", () => {
    const cssPath = path.resolve(process.cwd(), "src/app/globals.css");
    const css = fs.readFileSync(cssPath, "utf-8");

    expect(css).toContain(".schemata-md-editor .ProseMirror a");
    expect(css).toContain("color: #2563eb;");
    expect(css).toContain("text-decoration: underline;");
    expect(css).toContain("text-underline-offset: 2px;");
    expect(css).toContain("cursor: pointer;");
    expect(css).toContain(".schemata-md-editor .ProseMirror a:hover");
    expect(css).toContain("color: #1d4ed8;");
    expect(css).toContain(".dark .schemata-md-editor .ProseMirror a");
    expect(css).toContain("color: #60a5fa;");
    expect(css).toContain(".dark .schemata-md-editor .ProseMirror a:hover");
    expect(css).toContain("color: #93c5fd;");
  });
});
