import { describe, expect, it } from "vitest";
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
