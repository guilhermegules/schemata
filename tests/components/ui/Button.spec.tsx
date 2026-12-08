import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/Button";

describe("Button", () => {
  it("test_should_default_to_type_button_and_apply_variant_and_size_classes", () => {
    const html = ReactDOMServer.renderToString(
      <Button variant="outline" size="xs" className="font-mono">
        MD
      </Button>
    );

    expect(html).toContain('type="button"');
    expect(html).toContain("border-zinc-200");
    expect(html).toContain("font-mono");
    expect(html).toContain(">MD<");
  });
});
