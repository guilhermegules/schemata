import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EMOJI_CATALOG, EmojiPicker } from "@/components/EmojiPicker";

describe("EmojiPicker Component", () => {
  it("test_should_render_initial_emoji_trigger_button", () => {
    const element = React.createElement(EmojiPicker, {
      value: "🚀",
      onChange: () => {},
    });

    const html = ReactDOMServer.renderToString(element);

    expect(html).toContain("🚀");
    expect(html).toContain("Choose emoji icon");
  });

  it("test_should_fall_back_to_default_document_emoji_when_empty", () => {
    const element = React.createElement(EmojiPicker, {
      value: "",
      onChange: () => {},
    });

    const html = ReactDOMServer.renderToString(element);

    expect(html).toContain("📄");
  });

  it("test_should_contain_curated_architecture_and_tech_emojis_in_catalog", () => {
    const emojis = EMOJI_CATALOG.map((item) => item.emoji);

    expect(EMOJI_CATALOG.length).toBeGreaterThan(30);
    expect(emojis).toContain("📐");
    expect(emojis).toContain("🏗️");
    expect(emojis).toContain("⚡");
  });
});
