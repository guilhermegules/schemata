import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import RootLayout from "@/app/layout";

describe("RootLayout", () => {
  it("test_should_allow_vertical_scrolling_on_body_for_tall_pages", () => {
    const html = renderToStaticMarkup(RootLayout({ children: "Home content" }));

    expect(html).toContain("min-h-screen");
    expect(html).toContain("overflow-x-hidden");
    expect(html).not.toContain("overflow-hidden");
  });
});
