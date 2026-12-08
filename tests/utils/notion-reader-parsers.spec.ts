import { describe, expect, it } from "vitest";
import {
  isSyncEmbedAction,
  parseSaveNotionPageResponse,
  parseSyncEmbedResponse,
} from "@/utils/notion-reader-parsers";

describe("notion-reader-parsers", () => {
  it("test_should_validate_sync_embed_action_literals", () => {
    expect(isSyncEmbedAction("updated")).toBe(true);
    expect(isSyncEmbedAction("appended")).toBe(true);
    expect(isSyncEmbedAction("deleted")).toBe(false);
    expect(isSyncEmbedAction(undefined)).toBe(false);
  });

  it("test_should_return_empty_objects_for_non_record_payloads", () => {
    expect(parseSaveNotionPageResponse(null)).toEqual({});
    expect(parseSaveNotionPageResponse(["bad"])).toEqual({});
    expect(parseSyncEmbedResponse(null)).toEqual({});
    expect(parseSyncEmbedResponse(42)).toEqual({});
  });
});
