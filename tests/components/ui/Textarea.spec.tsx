import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Textarea } from "@/components/ui/Textarea";

describe("Textarea", () => {
  it("test_should_render_textarea_with_base_and_custom_classes", () => {
    const html = ReactDOMServer.renderToString(
      <Textarea
        aria-label="Raw Markdown Editor"
        value="# Draft"
        onChange={() => {}}
        placeholder="Write here"
        className="min-h-[320px] font-mono"
      />
    );

    expect(html).toContain("<textarea");
    expect(html).toContain('aria-label="Raw Markdown Editor"');
    expect(html).toContain('placeholder="Write here"');
    expect(html).toContain("min-h-[320px]");
    expect(html).toContain("# Draft");
  });
});
