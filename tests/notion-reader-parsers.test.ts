import { describe, expect, it } from "vitest";
import {
  isSyncEmbedAction,
  parseSaveNotionPageResponse,
  parseSyncEmbedResponse,
} from "@/utils/notion-reader-parsers";
import { isRecord, isStringArray } from "@/utils/type-guards";

describe("type-guards", () => {
  it("test_should_identify_plain_records_and_reject_null_or_arrays", () => {
    expect(isRecord({ a: 1 })).toBe(true);
    expect(isRecord(null)).toBe(false);
    expect(isRecord(["a"])).toBe(false);
    expect(isRecord("text")).toBe(false);
  });

  it("test_should_identify_string_arrays_and_reject_mixed_arrays", () => {
    expect(isStringArray(["a", "b"])).toBe(true);
    expect(isStringArray([])).toBe(true);
    expect(isStringArray(["a", 1])).toBe(false);
    expect(isStringArray("not-an-array")).toBe(false);
  });
});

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
