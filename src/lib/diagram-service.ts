import crypto from "crypto";
import { sanitizeAppState } from "@/lib/sanitizer";
import type { DiagramCreateInput, DiagramDocument, DiagramUpdateInput } from "@/types/diagram";

const memoryDb = new Map<string, DiagramDocument>();

export class DiagramService {
  async getById(id: string): Promise<DiagramDocument | null> {
    return memoryDb.get(id) ?? null;
  }

  async getByNotionPageId(notionPageId: string): Promise<DiagramDocument | null> {
    for (const doc of memoryDb.values()) {
      if (doc.notionPageId === notionPageId) {
        return doc;
      }
    }
    return null;
  }

  async create(input: DiagramCreateInput): Promise<DiagramDocument> {
    if (!input.title || !input.notionPageId) {
      throw new Error("Missing required fields: title and notionPageId");
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const doc: DiagramDocument = {
      id,
      title: input.title,
      notionPageId: input.notionPageId,
      elements: input.elements || [],
      appState: sanitizeAppState(input.appState),
      fileRefs: {},
      createdAt: now,
      updatedAt: now,
    };

    memoryDb.set(id, doc);
    return doc;
  }

  async update(id: string, input: DiagramUpdateInput): Promise<DiagramDocument | null> {
    const existing = memoryDb.get(id);
    if (!existing) {
      return null;
    }

    const updated: DiagramDocument = {
      ...existing,
      title: input.title ?? existing.title,
      elements: input.elements ?? existing.elements,
      appState: input.appState
        ? sanitizeAppState({ ...existing.appState, ...input.appState })
        : existing.appState,
      fileRefs: input.fileRefs ? { ...existing.fileRefs, ...input.fileRefs } : existing.fileRefs,
      updatedAt: new Date().toISOString(),
    };

    memoryDb.set(id, updated);
    return updated;
  }
}

export const diagramService = new DiagramService();
