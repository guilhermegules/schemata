import { Client } from "@notionhq/client";
import { blocksToMarkdown, preserveNotionEmbeds } from "@/lib/notion-markdown";
import type {
  NotionBlockItem,
  NotionPageDetail,
  NotionPageSummary,
  NotionUpdatePagePayload,
  NotionUpdatePageResult,
  PersistedExcalidrawScene,
} from "@/types/notion";
import type { NotionCredentials } from "@/types/notion-credentials";

export { blocksToMarkdown } from "@/lib/notion-markdown";

interface MinimalRichTextItem {
  plain_text?: string;
  type?: string;
  text?: {
    content?: string;
  };
}

interface RawNotionPage {
  id: string;
  url?: string;
  last_edited_time?: string;
  icon?: {
    type?: string;
    emoji?: string;
  };
  properties?: Record<
    string,
    {
      type?: string;
      title?: MinimalRichTextItem[];
      rich_text?: MinimalRichTextItem[];
      [key: string]: unknown;
    }
  >;
}

interface RawNotionBlock {
  id: string;
  type: string;
  has_children?: boolean;
  paragraph?: { rich_text?: MinimalRichTextItem[] };
  heading_1?: { rich_text?: MinimalRichTextItem[] };
  heading_2?: { rich_text?: MinimalRichTextItem[] };
  heading_3?: { rich_text?: MinimalRichTextItem[] };
  bulleted_list_item?: { rich_text?: MinimalRichTextItem[] };
  numbered_list_item?: { rich_text?: MinimalRichTextItem[] };
  to_do?: { rich_text?: MinimalRichTextItem[] };
  toggle?: { rich_text?: MinimalRichTextItem[] };
  quote?: { rich_text?: MinimalRichTextItem[] };
  callout?: { rich_text?: MinimalRichTextItem[] };
  code?: { rich_text?: MinimalRichTextItem[] };
  divider?: Record<string, never>;
  embed?: { url?: string };
  image?: {
    type?: "file" | "external";
    file?: { url?: string };
    external?: { url?: string };
  };
}

const DEFAULT_PAGE_TITLE = "Untitled Architecture Note";
const DEFAULT_PAGE_ICON = "📄";
const EXCALIDRAW_DATA_PROPERTY = "Excalidraw Data";
const NOTION_RICH_TEXT_CHUNK_SIZE = 2000;
const MAX_NOTION_RICH_TEXT_CHUNKS = 100;

const ALLOWED_TEXT_BLOCK_TYPES = [
  "paragraph",
  "heading_1",
  "heading_2",
  "heading_3",
  "bulleted_list_item",
  "numbered_list_item",
  "to_do",
  "toggle",
  "quote",
  "callout",
  "code",
];

const mockPageStore = new Map<string, NotionPageDetail>([
  [
    "mock-page-1",
    {
      page: {
        id: "mock-page-1",
        title: "Platform Core Architecture",
        icon: "🏗️",
        lastEditedTime: new Date().toISOString(),
        url: "https://notion.so/mock-page-1",
      },
      blocks: [
        { id: "b1", type: "heading_1", content: "System Overview", hasChildren: false },
        {
          id: "b2",
          type: "paragraph",
          content:
            "This document describes the high-level service interaction and component boundary contracts.",
          hasChildren: false,
        },
      ],
      markdown:
        "# System Overview\n\nThis document describes the high-level service interaction and component boundary contracts.",
    },
  ],
  [
    "mock-page-2",
    {
      page: {
        id: "mock-page-2",
        title: "Ingestion Pipeline ADR",
        icon: "⚡",
        lastEditedTime: new Date().toISOString(),
        url: "https://notion.so/mock-page-2",
      },
      blocks: [
        { id: "b1", type: "heading_1", content: "Ingestion Pipeline", hasChildren: false },
        {
          id: "b2",
          type: "paragraph",
          content: "Async worker pool processing incoming events with idempotency keys.",
          hasChildren: false,
        },
      ],
      markdown:
        "# Ingestion Pipeline\n\nAsync worker pool processing incoming events with idempotency keys.",
    },
  ],
]);

export function isValidNotionId(id: string): boolean {
  if (!id || typeof id !== "string") return false;
  const clean = id.replace(/-/g, "");
  return /^[0-9a-f]{32}$/i.test(clean);
}

function getNotionClient(credentials?: NotionCredentials): Client | null {
  const apiKey = credentials !== undefined ? credentials.apiKey : process.env.NOTION_API_KEY;
  if (!apiKey || apiKey.startsWith("ntn_mock_")) {
    return null;
  }
  return new Client({
    auth: apiKey,
    notionVersion: "2026-03-11",
  });
}

export async function validateNotionCredentials(
  credentials: NotionCredentials
): Promise<{ valid: boolean; error?: string }> {
  const apiKey = credentials.apiKey?.trim() ?? "";
  if (!apiKey) {
    return { valid: false, error: "Notion API token is required." };
  }

  const databaseId = credentials.databaseId?.trim() ?? "";
  if (databaseId && !isValidNotionId(databaseId)) {
    return {
      valid: false,
      error: "Notion Database ID must be a valid 32-character Notion UUID.",
    };
  }

  if (apiKey.startsWith("ntn_mock_")) {
    return { valid: true };
  }

  try {
    const client = new Client({
      auth: apiKey,
      notionVersion: "2026-03-11",
    });
    const validationChecks: Array<Promise<unknown>> = [client.users.me({})];
    if (databaseId) {
      validationChecks.push(resolveDataSourceId(client, databaseId));
    }
    await Promise.all(validationChecks);
    return { valid: true };
  } catch (err) {
    const message =
      err instanceof Error && err.message ? err.message : "Failed to verify Notion credentials.";
    return { valid: false, error: message };
  }
}

function normalizeNotionId(id: string): string {
  const clean = id.replace(/-/g, "");
  if (clean.length === 32) {
    return `${clean.slice(0, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}-${clean.slice(16, 20)}-${clean.slice(20)}`;
  }
  return id;
}

export function formatRichText(richTextArray?: readonly MinimalRichTextItem[]): string {
  if (!Array.isArray(richTextArray)) return "";
  return richTextArray.map((t) => t.plain_text || t.text?.content || "").join("");
}

export function parseBlockContent(block: RawNotionBlock): { type: string; content: string } {
  switch (block.type) {
    case "paragraph":
      return {
        type: block.type,
        content: formatRichText(block.paragraph?.rich_text),
      };
    case "heading_1":
      return {
        type: block.type,
        content: formatRichText(block.heading_1?.rich_text),
      };
    case "heading_2":
      return {
        type: block.type,
        content: formatRichText(block.heading_2?.rich_text),
      };
    case "heading_3":
      return {
        type: block.type,
        content: formatRichText(block.heading_3?.rich_text),
      };
    case "bulleted_list_item":
      return {
        type: block.type,
        content: formatRichText(block.bulleted_list_item?.rich_text),
      };
    case "numbered_list_item":
      return {
        type: block.type,
        content: formatRichText(block.numbered_list_item?.rich_text),
      };
    case "to_do":
      return {
        type: block.type,
        content: formatRichText(block.to_do?.rich_text),
      };
    case "toggle":
      return {
        type: block.type,
        content: formatRichText(block.toggle?.rich_text),
      };
    case "quote":
      return {
        type: block.type,
        content: formatRichText(block.quote?.rich_text),
      };
    case "callout":
      return {
        type: block.type,
        content: formatRichText(block.callout?.rich_text),
      };
    case "code":
      return {
        type: block.type,
        content: formatRichText(block.code?.rich_text),
      };
    case "divider":
      return { type: block.type, content: "---" };
    case "embed":
      return { type: block.type, content: block.embed?.url || "" };
    case "image":
      if (block.image?.type === "file") {
        return { type: block.type, content: block.image.file?.url || "" };
      }
      return { type: block.type, content: block.image?.external?.url || "" };
    default:
      return { type: block.type, content: "" };
  }
}

function extractPageTitle(properties?: RawNotionPage["properties"]): string {
  if (!properties) return "Untitled";
  for (const key of Object.keys(properties)) {
    const prop = properties[key];
    if (prop.type === "title" && Array.isArray(prop.title) && prop.title.length > 0) {
      return formatRichText(prop.title);
    }
  }
  return "Untitled";
}

function findTitlePropertyName(properties?: RawNotionPage["properties"]): string {
  if (!properties) return "title";
  for (const key of Object.keys(properties)) {
    const prop = properties[key];
    if (prop.type === "title") {
      return key;
    }
  }
  return "title";
}

function mapRawPageToSummary(item: RawNotionPage): NotionPageSummary {
  return {
    id: item.id,
    title: extractPageTitle(item.properties),
    icon: item.icon?.type === "emoji" ? item.icon.emoji : DEFAULT_PAGE_ICON,
    lastEditedTime: item.last_edited_time || new Date().toISOString(),
    url: item.url || `https://notion.so/${item.id}`,
  };
}

async function resolveDataSourceId(client: Client, databaseId: string): Promise<string> {
  const cleanDbId = normalizeNotionId(databaseId);
  const database = (await client.databases.retrieve({
    database_id: cleanDbId,
  })) as { data_sources?: Array<{ id: string }> };

  const primaryDataSourceId = database.data_sources?.[0]?.id;
  if (!primaryDataSourceId) {
    throw new Error(`Notion database ${cleanDbId} has no accessible data sources.`);
  }
  return primaryDataSourceId;
}

export async function listNotionDatabasePages(
  credentials?: NotionCredentials
): Promise<NotionPageSummary[]> {
  const client = getNotionClient(credentials);
  const databaseId =
    credentials !== undefined ? credentials.databaseId : process.env.NOTION_DATABASE_ID;

  if (!client) {
    return Array.from(mockPageStore.values()).map((entry) => entry.page);
  }

  if (databaseId) {
    const dataSourceId = await resolveDataSourceId(client, databaseId);
    const response = (await client.dataSources.query({
      data_source_id: dataSourceId,
      page_size: 50,
      result_type: "page",
    })) as { results?: RawNotionPage[] };
    return (response.results || []).map(mapRawPageToSummary);
  }

  const searchResponse = (await client.search({
    filter: { value: "page", property: "object" },
    page_size: 50,
  })) as { results?: RawNotionPage[] };

  return (searchResponse.results || []).map(mapRawPageToSummary);
}

export async function createNotionPage(
  input: {
    title: string;
    icon?: string;
  },
  credentials?: NotionCredentials
): Promise<NotionPageSummary> {
  const trimmedTitle = input.title.trim() || DEFAULT_PAGE_TITLE;
  const icon = input.icon?.trim() || DEFAULT_PAGE_ICON;
  const client = getNotionClient(credentials);
  const databaseId =
    credentials !== undefined ? credentials.databaseId : process.env.NOTION_DATABASE_ID;
  const parentPageId = credentials !== undefined ? undefined : process.env.NOTION_PARENT_PAGE_ID;

  if (!client || (!databaseId && !parentPageId)) {
    const id = `mock-page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const page: NotionPageSummary = {
      id,
      title: trimmedTitle,
      icon,
      lastEditedTime: new Date().toISOString(),
      url: `https://notion.so/${id}`,
    };
    mockPageStore.set(id, {
      page,
      blocks: [
        {
          id: `b-${Date.now()}`,
          type: "paragraph",
          content: "Start writing your architecture notes here...",
          hasChildren: false,
        },
      ],
      markdown: "Start writing your architecture notes here...",
    });
    return page;
  }

  const parent = databaseId
    ? {
        type: "data_source_id" as const,
        data_source_id: await resolveDataSourceId(client, databaseId),
      }
    : { type: "page_id" as const, page_id: normalizeNotionId(parentPageId as string) };

  const created = (await client.pages.create({
    parent: parent as unknown as never,
    icon: { type: "emoji", emoji: icon } as unknown as never,
    properties: {
      title: {
        title: [{ type: "text", text: { content: trimmedTitle } }],
      },
    } as unknown as never,
  })) as RawNotionPage;

  return mapRawPageToSummary(created);
}

function parseExcalidrawProperty(
  properties?: RawNotionPage["properties"]
): PersistedExcalidrawScene | undefined {
  if (!properties) return undefined;
  const prop = properties[EXCALIDRAW_DATA_PROPERTY];
  if (prop?.type !== "rich_text" || !Array.isArray(prop.rich_text)) {
    return undefined;
  }

  const rawJson = formatRichText(prop.rich_text).trim();
  if (!rawJson) {
    return { elements: [] };
  }

  try {
    const parsed = JSON.parse(rawJson) as Partial<PersistedExcalidrawScene>;
    if (!parsed || !Array.isArray(parsed.elements)) {
      return { elements: [] };
    }
    return {
      elements: parsed.elements,
      appState: parsed.appState,
    };
  } catch {
    return { elements: [] };
  }
}

export async function saveNotionExcalidrawData(
  pageId: string,
  scene: PersistedExcalidrawScene,
  credentials?: NotionCredentials
): Promise<boolean> {
  const client = getNotionClient(credentials);
  if (!client || !isValidNotionId(pageId)) {
    return false;
  }

  const activeElements = scene.elements.filter((el) => !el.isDeleted);
  const serialized = JSON.stringify({
    elements: activeElements,
    appState: scene.appState,
  });

  const maxChars = NOTION_RICH_TEXT_CHUNK_SIZE * MAX_NOTION_RICH_TEXT_CHUNKS;
  if (serialized.length > maxChars) {
    throw new Error(`Excalidraw diagram exceeds Notion property size limit (${maxChars} chars).`);
  }

  const chunks: Array<{ type: "text"; text: { content: string } }> = [];
  for (let i = 0; i < serialized.length; i += NOTION_RICH_TEXT_CHUNK_SIZE) {
    chunks.push({
      type: "text",
      text: { content: serialized.slice(i, i + NOTION_RICH_TEXT_CHUNK_SIZE) },
    });
  }

  const cleanPageId = normalizeNotionId(pageId);
  await client.pages.update({
    page_id: cleanPageId,
    properties: {
      [EXCALIDRAW_DATA_PROPERTY]: {
        rich_text: chunks,
      },
    } as unknown as never,
  });

  return true;
}

export async function getNotionPageDetail(
  pageId: string,
  credentials?: NotionCredentials
): Promise<NotionPageDetail> {
  const client = getNotionClient(credentials);

  if (!client || !isValidNotionId(pageId)) {
    const existing = mockPageStore.get(pageId);
    if (existing) {
      return existing;
    }
    const fallbackBlocks: NotionBlockItem[] = [
      { id: "b1", type: "heading_1", content: "System Overview", hasChildren: false },
      {
        id: "b2",
        type: "paragraph",
        content:
          "This document describes the high-level service interaction and component boundary contracts.",
        hasChildren: false,
      },
      { id: "b3", type: "heading_2", content: "Component Boundaries", hasChildren: false },
      {
        id: "b4",
        type: "bulleted_list_item",
        content: "Edge Gateway Router",
        hasChildren: false,
      },
      {
        id: "b5",
        type: "bulleted_list_item",
        content: "Async Worker Ingestion Pool",
        hasChildren: false,
      },
    ];
    return {
      page: {
        id: pageId,
        title: "Sample Notion Document",
        icon: "📝",
        lastEditedTime: new Date().toISOString(),
        url: `https://notion.so/${pageId}`,
      },
      blocks: fallbackBlocks,
      markdown: blocksToMarkdown(fallbackBlocks),
    };
  }

  const cleanPageId = normalizeNotionId(pageId);

  const [rawPage, blocksResponse, markdownResponse] = await Promise.all([
    client.pages.retrieve({ page_id: cleanPageId }) as Promise<RawNotionPage>,
    client.blocks.children.list({
      block_id: cleanPageId,
      page_size: 100,
    }) as Promise<{ results?: RawNotionBlock[] }>,
    typeof client.pages.retrieveMarkdown === "function"
      ? client.pages
          .retrieveMarkdown({ page_id: cleanPageId, markdown_version: "v2" })
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const title = extractPageTitle(rawPage.properties);
  const iconEmoji = rawPage.icon?.type === "emoji" ? rawPage.icon.emoji : DEFAULT_PAGE_ICON;
  const pageUrl = rawPage.url || `https://notion.so/${cleanPageId}`;
  const lastEditedTime = rawPage.last_edited_time || new Date().toISOString();

  const blocks: NotionBlockItem[] = [];
  for (const b of blocksResponse.results || []) {
    const { type, content } = parseBlockContent(b);
    blocks.push({
      id: b.id,
      type,
      content,
      hasChildren: Boolean(b.has_children),
    });
  }

  return {
    page: {
      id: rawPage.id,
      title,
      icon: iconEmoji,
      lastEditedTime,
      url: pageUrl,
    },
    blocks,
    markdown: markdownResponse?.markdown ?? blocksToMarkdown(blocks),
    markdownTruncated: markdownResponse?.truncated,
    unknownBlockIds: markdownResponse?.unknown_block_ids,
    excalidrawData: parseExcalidrawProperty(rawPage.properties),
  };
}

export async function upsertNotionEmbedBlock(
  pageId: string,
  embedUrl: string,
  credentials?: NotionCredentials
): Promise<{ action: "updated" | "appended"; blockId: string }> {
  const client = getNotionClient(credentials);
  if (!client || !isValidNotionId(pageId)) {
    return { action: "appended", blockId: "mock-embed-block-id" };
  }

  const cleanPageId = normalizeNotionId(pageId);
  const listData = (await client.blocks.children.list({
    block_id: cleanPageId,
    page_size: 100,
  })) as { results?: RawNotionBlock[] };

  const existingEmbed = (listData.results || []).find((b) => {
    return (
      b.type === "embed" &&
      Boolean(b.embed?.url && (b.embed.url.includes("/embed/") || b.embed.url === embedUrl))
    );
  });

  if (existingEmbed) {
    await client.blocks.update({
      block_id: existingEmbed.id,
      embed: { url: embedUrl } as unknown as never,
    });
    return { action: "updated", blockId: existingEmbed.id };
  }

  const appendResponse = (await client.blocks.children.append({
    block_id: cleanPageId,
    children: [
      {
        object: "block",
        type: "embed",
        embed: {
          url: embedUrl,
        },
      } as unknown as never,
    ],
  })) as { results?: Array<{ id: string }> };

  const createdBlock = appendResponse.results?.[0];
  return { action: "appended", blockId: createdBlock?.id || "appended-block-id" };
}

export async function updateNotionPageContent(
  pageId: string,
  updates: NotionUpdatePagePayload,
  credentials?: NotionCredentials
): Promise<NotionUpdatePageResult> {
  const client = getNotionClient(credentials);
  if (!client || !isValidNotionId(pageId)) {
    const existing = mockPageStore.get(pageId) ?? {
      page: {
        id: pageId,
        title: updates.title ?? "Sample Notion Document",
        icon: DEFAULT_PAGE_ICON,
        lastEditedTime: new Date().toISOString(),
        url: `https://notion.so/${pageId}`,
      },
      blocks: [],
    };

    const nextPage: NotionPageSummary = {
      ...existing.page,
      title: updates.title !== undefined ? updates.title : existing.page.title,
      lastEditedTime: new Date().toISOString(),
    };

    let nextBlocks = [...existing.blocks];
    if (Array.isArray(updates.blocks)) {
      const updatedMap = new Map(updates.blocks.map((b) => [b.id, b]));
      nextBlocks = nextBlocks.map((b) => {
        const match = updatedMap.get(b.id);
        return match ? { ...b, type: match.type, content: match.content } : b;
      });
      for (const b of updates.blocks) {
        if (b.id.startsWith("new-")) {
          nextBlocks.push({
            id: `mock-block-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: b.type,
            content: b.content,
            hasChildren: false,
          });
        }
      }
    }

    const nextMarkdown =
      updates.markdown !== undefined
        ? preserveNotionEmbeds(existing.markdown ?? "", updates.markdown)
        : Array.isArray(updates.blocks)
          ? blocksToMarkdown(nextBlocks)
          : existing.markdown;

    mockPageStore.set(pageId, { page: nextPage, blocks: nextBlocks, markdown: nextMarkdown });

    return {
      updatedTitle: updates.title,
      updatedBlockCount: updates.blocks?.length || 0,
      ...(updates.markdown !== undefined ? { markdownUpdated: true } : {}),
    };
  }

  const cleanPageId = normalizeNotionId(pageId);
  let updatedTitle: string | undefined;

  if (updates.title !== undefined) {
    const rawPage = (await client.pages.retrieve({
      page_id: cleanPageId,
    })) as RawNotionPage;

    const titlePropName = findTitlePropertyName(rawPage.properties);

    await client.pages.update({
      page_id: cleanPageId,
      properties: {
        [titlePropName]: {
          title: [{ type: "text", text: { content: updates.title } }],
        },
      } as unknown as never,
    });

    updatedTitle = updates.title;
  }

  if (updates.markdown !== undefined) {
    const currentMarkdownResponse =
      typeof client.pages.retrieveMarkdown === "function"
        ? await client.pages
            .retrieveMarkdown({ page_id: cleanPageId, markdown_version: "v2" })
            .catch(() => null)
        : null;

    const safeMarkdown = preserveNotionEmbeds(
      currentMarkdownResponse?.markdown ?? "",
      updates.markdown
    );

    const updateResponse = await client.pages.updateMarkdown({
      page_id: cleanPageId,
      markdown_version: "v2",
      type: "replace_content",
      replace_content: {
        new_str: safeMarkdown,
        allow_deleting_content: false,
      },
    });

    return {
      updatedTitle,
      updatedBlockCount: 0,
      markdownUpdated: true,
      markdownTruncated: updateResponse.truncated,
      unknownBlockIds: updateResponse.unknown_block_ids,
      warnings: updateResponse.warnings,
    };
  }

  let updatedBlockCount = 0;
  if (Array.isArray(updates.blocks)) {
    const allowedBlocks = updates.blocks.filter((b) => ALLOWED_TEXT_BLOCK_TYPES.includes(b.type));
    const existingBlocks = allowedBlocks.filter((b) => !b.id.startsWith("new-"));
    const newBlocks = allowedBlocks.filter((b) => b.id.startsWith("new-"));

    const existingResults = await Promise.allSettled(
      existingBlocks.map((b) => {
        const richText = [{ type: "text", text: { content: b.content } }];
        return client.blocks.update({
          block_id: b.id,
          [b.type]: { rich_text: richText },
        } as unknown as never);
      })
    );

    for (let i = 0; i < existingResults.length; i++) {
      const result = existingResults[i];
      if (result.status === "fulfilled") {
        updatedBlockCount++;
      } else {
        console.warn(`Failed to update block ${existingBlocks[i].id}:`, result.reason);
      }
    }

    for (const b of newBlocks) {
      const richText = [{ type: "text", text: { content: b.content } }];
      try {
        await client.blocks.children.append({
          block_id: cleanPageId,
          children: [
            {
              object: "block",
              type: b.type,
              [b.type]: { rich_text: richText },
            } as unknown as never,
          ],
        });
        updatedBlockCount++;
      } catch (err) {
        console.warn(`Failed to update block ${b.id}:`, err);
      }
    }
  }

  return { updatedTitle, updatedBlockCount };
}
