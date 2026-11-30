import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NotionReader } from "@/components/NotionReader";
import type { NotionPageDetail } from "@/types/notion";

describe("NotionReader Component", () => {
  const mockPageDetail: NotionPageDetail = {
    page: {
      id: "page-test",
      title: "System Spec Document",
      icon: "📄",
      lastEditedTime: "2026-11-20T12:00:00Z",
      url: "https://notion.so/page-test",
    },
    blocks: [
      {
        id: "b1",
        type: "paragraph",
        content: "Overview of platform architecture.",
        hasChildren: false,
      },
    ],
  };

  it("test_should_render_notion_reader_view_mode", () => {
    // Arrange
    const pageDetail = mockPageDetail;

    // Act
    const html = ReactDOMServer.renderToString(React.createElement(NotionReader, { pageDetail }));

    // Assert
    expect(html).toContain("System Spec Document");
    expect(html).toContain("Overview of platform architecture.");
    expect(html).toContain("Edit");
  });

  it("test_should_render_home_back_link_and_add_note_controls", () => {
    // Arrange
    const pageDetail = mockPageDetail;

    // Act
    const html = ReactDOMServer.renderToString(React.createElement(NotionReader, { pageDetail }));

    // Assert
    expect(html).toContain('href="/"');
    expect(html).toContain("Home");
    expect(html).toContain("Add note:");
    expect(html).toContain("Paragraph");
    expect(html).toContain("Heading");
    expect(html).toContain("Bullet");
    expect(html).toContain("To-do");
  });

  it("test_should_render_todo_quote_callout_and_code_blocks", () => {
    // Arrange
    const richPageDetail: NotionPageDetail = {
      page: mockPageDetail.page,
      blocks: [
        { id: "b-todo", type: "to_do", content: "Verify schema migration", hasChildren: false },
        { id: "b-quote", type: "quote", content: "Design for failure.", hasChildren: false },
        { id: "b-callout", type: "callout", content: "Requires API key.", hasChildren: false },
        { id: "b-code", type: "code", content: "const ok = true;", hasChildren: false },
      ],
    };

    // Act
    const html = ReactDOMServer.renderToString(
      React.createElement(NotionReader, { pageDetail: richPageDetail })
    );

    // Assert
    expect(html).toContain("Verify schema migration");
    expect(html).toContain("Design for failure.");
    expect(html).toContain("Requires API key.");
    expect(html).toContain("const ok = true;");
    expect(html).toContain("<blockquote");
    expect(html).toContain("<pre");
  });
});
