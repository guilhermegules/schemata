import type { NotionBlockItem } from "@/types/notion";

const NOTION_EMBED_PATTERN = /<embed\b[^>]*\/?>|https?:\/\/[^\s)]+\/embed\/[^\s)]+/gi;

export function blocksToMarkdown(blocks: readonly NotionBlockItem[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading_1":
          return `# ${block.content}`;
        case "heading_2":
          return `## ${block.content}`;
        case "heading_3":
          return `### ${block.content}`;
        case "bulleted_list_item":
          return `- ${block.content}`;
        case "numbered_list_item":
          return `1. ${block.content}`;
        case "to_do":
          return `- [ ] ${block.content}`;
        case "quote":
        case "callout":
          return `> ${block.content}`;
        case "code":
          return `\`\`\`\n${block.content}\n\`\`\``;
        case "divider":
          return "---";
        case "embed":
          return block.content ? `<embed url="${block.content}" />` : "";
        case "image":
          return block.content ? `![](${block.content})` : "";
        default:
          return block.content;
      }
    })
    .filter((line) => line.length > 0)
    .join("\n\n");
}

export function preserveNotionEmbeds(existingMarkdown: string, nextMarkdown: string): string {
  const existingEmbeds = existingMarkdown.match(NOTION_EMBED_PATTERN) ?? [];
  if (existingEmbeds.length === 0) {
    return nextMarkdown;
  }

  const missingEmbeds = existingEmbeds.filter((embed) => !nextMarkdown.includes(embed));
  if (missingEmbeds.length === 0) {
    return nextMarkdown;
  }

  const trimmed = nextMarkdown.trimEnd();
  return `${trimmed}${trimmed ? "\n\n" : ""}${missingEmbeds.join("\n\n")}`;
}
