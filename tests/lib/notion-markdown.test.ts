import { describe, expect, it } from "vitest";
import { blocksToMarkdown, preserveNotionEmbeds } from "@/lib/notion-markdown";
import type { NotionBlockItem } from "@/types/notion";

describe("notion-markdown utilities", () => {
  it("test_should_convert_all_supported_notion_blocks_to_markdown_and_skip_empty_entries", () => {
    const blocks: NotionBlockItem[] = [
      { id: "b1", type: "heading_1", content: "Architecture", hasChildren: false },
      { id: "b2", type: "heading_2", content: "Overview", hasChildren: false },
      { id: "b3", type: "heading_3", content: "Details", hasChildren: false },
      { id: "b4", type: "bulleted_list_item", content: "Item one", hasChildren: false },
      { id: "b5", type: "numbered_list_item", content: "First step", hasChildren: false },
      { id: "b6", type: "to_do", content: "Ship feature", hasChildren: false },
      { id: "b7", type: "quote", content: "Simplicity scales", hasChildren: false },
      { id: "b8", type: "callout", content: "Safe sync active", hasChildren: false },
      { id: "b9", type: "code", content: "const x = 1;", hasChildren: false },
      { id: "b10", type: "divider", content: "", hasChildren: false },
      {
        id: "b11",
        type: "embed",
        content: "https://app.schemata.dev/embed/d1",
        hasChildren: false,
      },
      { id: "b12", type: "embed", content: "", hasChildren: false },
      {
        id: "b13",
        type: "image",
        content: "https://app.schemata.dev/img/diagram.png",
        hasChildren: false,
      },
      { id: "b14", type: "image", content: "", hasChildren: false },
      { id: "b15", type: "paragraph", content: "Closing notes.", hasChildren: false },
      { id: "b16", type: "paragraph", content: "", hasChildren: false },
    ];

    const markdown = blocksToMarkdown(blocks);

    expect(markdown).toBe(
      [
        "# Architecture",
        "## Overview",
        "### Details",
        "- Item one",
        "1. First step",
        "- [ ] Ship feature",
        "> Simplicity scales",
        "> Safe sync active",
        "```\nconst x = 1;\n```",
        "---",
        '<embed url="https://app.schemata.dev/embed/d1" />',
        "![](https://app.schemata.dev/img/diagram.png)",
        "Closing notes.",
      ].join("\n\n")
    );
  });

  it("test_should_append_missing_embed_tags_and_urls_without_duplicating_present_embeds", () => {
    const existingMarkdown = [
      "# Spec",
      '<embed url="https://app.schemata.dev/embed/d1" />',
      "https://app.schemata.dev/embed/d2",
    ].join("\n\n");
    const nextMarkdown = '# Updated\n\n<embed url="https://app.schemata.dev/embed/d1" />';

    const result = preserveNotionEmbeds(existingMarkdown, nextMarkdown);

    expect(result).toBe(
      '# Updated\n\n<embed url="https://app.schemata.dev/embed/d1" />\n\nhttps://app.schemata.dev/embed/d2'
    );
    expect(result.match(/app\.schemata\.dev\/embed\/d1/g)).toHaveLength(1);
  });

  it("test_should_return_next_markdown_unchanged_when_existing_has_no_embeds_or_next_is_empty", () => {
    const plainExisting = "# Plain";
    const editedNext = "# Edited";
    const embedExisting = '<embed url="https://app.schemata.dev/embed/d1" />';
    const emptyNext = "";

    const unchangedResult = preserveNotionEmbeds(plainExisting, editedNext);
    const emptyNextResult = preserveNotionEmbeds(embedExisting, emptyNext);

    expect(unchangedResult).toBe("# Edited");
    expect(emptyNextResult).toBe('<embed url="https://app.schemata.dev/embed/d1" />');
  });
});
