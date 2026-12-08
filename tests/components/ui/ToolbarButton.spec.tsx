import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ToolbarButton } from "@/components/ui/ToolbarButton";

describe("ToolbarButton", () => {
  it("test_should_render_active_and_inactive_styles_with_accessible_labels", () => {
    const activeHtml = ReactDOMServer.renderToString(
      <ToolbarButton label="Bold" active onClick={() => {}}>
        <span>B</span>
      </ToolbarButton>
    );
    const inactiveHtml = ReactDOMServer.renderToString(
      <ToolbarButton label="Italic" onClick={() => {}}>
        <span>I</span>
      </ToolbarButton>
    );

    expect(activeHtml).toContain('aria-label="Bold"');
    expect(activeHtml).toContain('title="Bold"');
    expect(activeHtml).toContain("bg-zinc-200");
    expect(inactiveHtml).toContain('aria-label="Italic"');
    expect(inactiveHtml).not.toContain("bg-zinc-200");
  });
});
