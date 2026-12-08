import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Input } from "@/components/ui/Input";

describe("Input", () => {
  it("test_should_default_to_type_text_and_apply_base_and_custom_classes", () => {
    const html = ReactDOMServer.renderToString(
      <Input
        aria-label="Page Title"
        value="Architecture Notes"
        onChange={() => {}}
        placeholder="Enter title..."
        className="font-semibold"
      />
    );

    expect(html).toContain("<input");
    expect(html).toContain('type="text"');
    expect(html).toContain('aria-label="Page Title"');
    expect(html).toContain('value="Architecture Notes"');
    expect(html).toContain('placeholder="Enter title..."');
    expect(html).toContain("font-semibold");
  });
});
