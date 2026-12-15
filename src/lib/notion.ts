import { Client } from "@notionhq/client";
import type {
  BlockObjectRequest,
  UpdateBlockParameters,
} from "@notionhq/client/build/src/api-endpoints";
import { blocksToMarkdown, preserveNotionEmbeds } from "@/lib/notion-markdown";
import { sanitizeAppState } from "@/lib/sanitizer";
import type {
  NotionBlockItem,
  NotionPageDetail,
  NotionPageSummary,
  NotionUpdatePagePayload,
  NotionUpdatePageResult,
  PersistedExcalidrawScene,
} from "@/types/notion";
import type { NotionCredentials } from "@/types/notion-credentials";
import { isExcalidrawElement, isRecord } from "@/utils/type-guards";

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
] as const;

type AllowedTextBlockType = (typeof ALLOWED_TEXT_BLOCK_TYPES)[number];

function isAllowedTextBlockType(value: string): value is AllowedTextBlockType {
  return ALLOWED_TEXT_BLOCK_TYPES.some((type) => type === value);
}

function parseRichTextItems(value: unknown): MinimalRichTextItem[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items: MinimalRichTextItem[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const textObj = isRecord(item.text)
      ? {
          content: typeof item.text.content === "string" ? item.text.content : undefined,
        }
      : undefined;
    items.push({
      plain_text: typeof item.plain_text === "string" ? item.plain_text : undefined,
      type: typeof item.type === "string" ? item.type : undefined,
      text: textObj,
    });
  }
  return items;
}

function parseRawNotionPage(value: unknown): RawNotionPage | null {
  if (!isRecord(value) || typeof value.id !== "string") {
    return null;
  }

  let properties: RawNotionPage["properties"];
  if (isRecord(value.properties)) {
    const parsedProps: NonNullable<RawNotionPage["properties"]> = {};
    for (const [key, prop] of Object.entries(value.properties)) {
      if (!isRecord(prop)) continue;
      parsedProps[key] = {
        ...prop,
        type: typeof prop.type === "string" ? prop.type : undefined,
        title: parseRichTextItems(prop.title),
        rich_text: parseRichTextItems(prop.rich_text),
      };
    }
    properties = parsedProps;
  }

  const icon = isRecord(value.icon)
    ? {
        type: typeof value.icon.type === "string" ? value.icon.type : undefined,
        emoji: typeof value.icon.emoji === "string" ? value.icon.emoji : undefined,
      }
    : undefined;

  return {
    id: value.id,
    url: typeof value.url === "string" ? value.url : undefined,
    last_edited_time:
      typeof value.last_edited_time === "string" ? value.last_edited_time : undefined,
    icon,
    properties,
  };
}

function parseRawNotionPages(response: unknown): RawNotionPage[] {
  if (!isRecord(response) || !Array.isArray(response.results)) {
    return [];
  }
  const pages: RawNotionPage[] = [];
  for (const item of response.results) {
    const parsed = parseRawNotionPage(item);
    if (parsed) {
      pages.push(parsed);
    }
  }
  return pages;
}

function parseRichTextContainer(value: unknown): { rich_text?: MinimalRichTextItem[] } | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  return { rich_text: parseRichTextItems(value.rich_text) };
}

function parseRawNotionBlock(value: unknown): RawNotionBlock | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.type !== "string") {
    return null;
  }

  const embed = isRecord(value.embed)
    ? { url: typeof value.embed.url === "string" ? value.embed.url : undefined }
    : undefined;

  let image: RawNotionBlock["image"];
  if (isRecord(value.image)) {
    const imgType =
      value.image.type === "file" || value.image.type === "external" ? value.image.type : undefined;
    image = {
      type: imgType,
      file:
        isRecord(value.image.file) && typeof value.image.file.url === "string"
          ? { url: value.image.file.url }
          : undefined,
      external:
        isRecord(value.image.external) && typeof value.image.external.url === "string"
          ? { url: value.image.external.url }
          : undefined,
    };
  }

  return {
    id: value.id,
    type: value.type,
    has_children: typeof value.has_children === "boolean" ? value.has_children : undefined,
    paragraph: parseRichTextContainer(value.paragraph),
    heading_1: parseRichTextContainer(value.heading_1),
    heading_2: parseRichTextContainer(value.heading_2),
    heading_3: parseRichTextContainer(value.heading_3),
    bulleted_list_item: parseRichTextContainer(value.bulleted_list_item),
    numbered_list_item: parseRichTextContainer(value.numbered_list_item),
    to_do: parseRichTextContainer(value.to_do),
    toggle: parseRichTextContainer(value.toggle),
    quote: parseRichTextContainer(value.quote),
    callout: parseRichTextContainer(value.callout),
    code: parseRichTextContainer(value.code),
    embed,
    image,
  };
}

function parseRawNotionBlocks(response: unknown): RawNotionBlock[] {
  if (!isRecord(response) || !Array.isArray(response.results)) {
    return [];
  }
  const blocks: RawNotionBlock[] = [];
  for (const item of response.results) {
    const parsed = parseRawNotionBlock(item);
    if (parsed) {
      blocks.push(parsed);
    }
  }
  return blocks;
}

type TextRichTextItem = { type: "text"; text: { content: string } };

function buildBlockUpdatePayload(
  blockId: string,
  type: AllowedTextBlockType,
  richText: TextRichTextItem[]
): UpdateBlockParameters {
  switch (type) {
    case "paragraph":
      return { block_id: blockId, paragraph: { rich_text: richText } };
    case "heading_1":
      return { block_id: blockId, heading_1: { rich_text: richText } };
    case "heading_2":
      return { block_id: blockId, heading_2: { rich_text: richText } };
    case "heading_3":
      return { block_id: blockId, heading_3: { rich_text: richText } };
    case "bulleted_list_item":
      return { block_id: blockId, bulleted_list_item: { rich_text: richText } };
    case "numbered_list_item":
      return { block_id: blockId, numbered_list_item: { rich_text: richText } };
    case "to_do":
      return { block_id: blockId, to_do: { rich_text: richText } };
    case "toggle":
      return { block_id: blockId, toggle: { rich_text: richText } };
    case "quote":
      return { block_id: blockId, quote: { rich_text: richText } };
    case "callout":
      return { block_id: blockId, callout: { rich_text: richText } };
    case "code":
      return { block_id: blockId, code: { rich_text: richText } };
  }
}

function buildBlockAppendChild(
  type: AllowedTextBlockType,
  richText: TextRichTextItem[]
): BlockObjectRequest {
  switch (type) {
    case "paragraph":
      return { object: "block", type: "paragraph", paragraph: { rich_text: richText } };
    case "heading_1":
      return { object: "block", type: "heading_1", heading_1: { rich_text: richText } };
    case "heading_2":
      return { object: "block", type: "heading_2", heading_2: { rich_text: richText } };
    case "heading_3":
      return { object: "block", type: "heading_3", heading_3: { rich_text: richText } };
    case "bulleted_list_item":
      return {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: { rich_text: richText },
      };
    case "numbered_list_item":
      return {
        object: "block",
        type: "numbered_list_item",
        numbered_list_item: { rich_text: richText },
      };
    case "to_do":
      return { object: "block", type: "to_do", to_do: { rich_text: richText } };
    case "toggle":
      return { object: "block", type: "toggle", toggle: { rich_text: richText } };
    case "quote":
      return { object: "block", type: "quote", quote: { rich_text: richText } };
    case "callout":
      return { object: "block", type: "callout", callout: { rich_text: richText } };
    case "code":
      return {
        object: "block",
        type: "code",
        code: { rich_text: richText, language: "plain text" },
      };
  }
}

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

function hasExcalidrawDataValue(properties?: RawNotionPage["properties"]): boolean {
  if (!properties) return false;
  const prop = properties[EXCALIDRAW_DATA_PROPERTY];
  if (prop?.type !== "rich_text" || !Array.isArray(prop.rich_text)) {
    return false;
  }

  const rawJson = formatRichText(prop.rich_text).trim();
  if (!rawJson) {
    return false;
  }

  try {
    const parsed = JSON.parse(rawJson) as { elements?: Array<{ isDeleted?: boolean }> };
    if (Array.isArray(parsed?.elements)) {
      return parsed.elements.some((el) => !el?.isDeleted);
    }
    return true;
  } catch {
    return true;
  }
}

function mapRawPageToSummary(item: RawNotionPage): NotionPageSummary {
  return {
    id: item.id,
    title: extractPageTitle(item.properties),
    icon: item.icon?.type === "emoji" ? item.icon.emoji : DEFAULT_PAGE_ICON,
    lastEditedTime: item.last_edited_time || new Date().toISOString(),
    url: item.url || `https://notion.so/${item.id}`,
    hasExcalidrawData: hasExcalidrawDataValue(item.properties),
  };
}

async function resolveDataSourceId(client: Client, databaseId: string): Promise<string> {
  const cleanDbId = normalizeNotionId(databaseId);
  const database: unknown = await client.databases.retrieve({
    database_id: cleanDbId,
  });

  const dataSources =
    isRecord(database) && Array.isArray(database.data_sources) ? database.data_sources : [];
  const firstSource = dataSources[0];
  const primaryDataSourceId =
    isRecord(firstSource) && typeof firstSource.id === "string" ? firstSource.id : undefined;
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
    const response: unknown = await client.dataSources.query({
      data_source_id: dataSourceId,
      page_size: 50,
      result_type: "page",
    });
    return parseRawNotionPages(response).map(mapRawPageToSummary);
  }

  const searchResponse: unknown = await client.search({
    filter: { value: "page", property: "object" },
    page_size: 50,
  });

  return parseRawNotionPages(searchResponse).map(mapRawPageToSummary);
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
    : { type: "page_id" as const, page_id: normalizeNotionId(parentPageId ?? "") };

  const created: unknown = await client.pages.create({
    parent,
    icon: { type: "emoji", emoji: icon },
    properties: {
      title: {
        title: [{ type: "text", text: { content: trimmedTitle } }],
      },
    },
  });

  const parsedCreated = parseRawNotionPage(created);
  if (!parsedCreated) {
    throw new Error("Unexpected response when creating Notion page.");
  }

  return mapRawPageToSummary(parsedCreated);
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
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed) || !Array.isArray(parsed.elements)) {
      return { elements: [] };
    }
    return {
      elements: parsed.elements.filter(isExcalidrawElement),
      appState: parsed.appState !== undefined ? sanitizeAppState(parsed.appState) : undefined,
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
    },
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

  const [rawPageResponse, blocksResponse, markdownResponse] = await Promise.all([
    client.pages.retrieve({ page_id: cleanPageId }),
    client.blocks.children.list({
      block_id: cleanPageId,
      page_size: 100,
    }),
    typeof client.pages.retrieveMarkdown === "function"
      ? client.pages
          .retrieveMarkdown({ page_id: cleanPageId, markdown_version: "v2" })
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const rawPage = parseRawNotionPage(rawPageResponse) ?? { id: cleanPageId };
  const title = extractPageTitle(rawPage.properties);
  const iconEmoji = rawPage.icon?.type === "emoji" ? rawPage.icon.emoji : DEFAULT_PAGE_ICON;
  const pageUrl = rawPage.url || `https://notion.so/${cleanPageId}`;
  const lastEditedTime = rawPage.last_edited_time || new Date().toISOString();

  const blocks: NotionBlockItem[] = [];
  for (const b of parseRawNotionBlocks(blocksResponse)) {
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
  const listData: unknown = await client.blocks.children.list({
    block_id: cleanPageId,
    page_size: 100,
  });

  const existingEmbed = parseRawNotionBlocks(listData).find((b) => {
    return (
      b.type === "embed" &&
      Boolean(b.embed?.url && (b.embed.url.includes("/embed/") || b.embed.url === embedUrl))
    );
  });

  if (existingEmbed) {
    await client.blocks.update({
      block_id: existingEmbed.id,
      embed: { url: embedUrl },
    });
    return { action: "updated", blockId: existingEmbed.id };
  }

  const appendResponse: unknown = await client.blocks.children.append({
    block_id: cleanPageId,
    children: [
      {
        object: "block",
        type: "embed",
        embed: {
          url: embedUrl,
        },
      },
    ],
  });

  const firstAppended =
    isRecord(appendResponse) && Array.isArray(appendResponse.results)
      ? appendResponse.results[0]
      : undefined;
  const createdBlockId =
    isRecord(firstAppended) && typeof firstAppended.id === "string"
      ? firstAppended.id
      : "appended-block-id";
  return { action: "appended", blockId: createdBlockId };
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
    const rawPageResponse: unknown = await client.pages.retrieve({
      page_id: cleanPageId,
    });
    const rawPage = parseRawNotionPage(rawPageResponse);
    const titlePropName = findTitlePropertyName(rawPage?.properties);

    await client.pages.update({
      page_id: cleanPageId,
      properties: {
        [titlePropName]: {
          title: [{ type: "text", text: { content: updates.title } }],
        },
      },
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
    const allowedBlocks: Array<{ id: string; type: AllowedTextBlockType; content: string }> = [];
    for (const b of updates.blocks) {
      if (isAllowedTextBlockType(b.type)) {
        allowedBlocks.push({ id: b.id, type: b.type, content: b.content });
      }
    }
    const existingBlocks = allowedBlocks.filter((b) => !b.id.startsWith("new-"));
    const newBlocks = allowedBlocks.filter((b) => b.id.startsWith("new-"));

    const existingResults = await Promise.allSettled(
      existingBlocks.map((b) => {
        const richText: TextRichTextItem[] = [{ type: "text", text: { content: b.content } }];
        return client.blocks.update(buildBlockUpdatePayload(b.id, b.type, richText));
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
      const richText: TextRichTextItem[] = [{ type: "text", text: { content: b.content } }];
      try {
        await client.blocks.children.append({
          block_id: cleanPageId,
          children: [buildBlockAppendChild(b.type, richText)],
        });
        updatedBlockCount++;
      } catch (err) {
        console.warn(`Failed to update block ${b.id}:`, err);
      }
    }
  }

  return { updatedTitle, updatedBlockCount };
}
