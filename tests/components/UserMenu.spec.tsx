import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/actions/auth", () => ({
  signOutUser: vi.fn(),
}));

import { UserMenu } from "@/components/UserMenu";

describe("UserMenu component", () => {
  it("test_should_render_empty_markup_when_user_is_null_or_undefined", () => {
    // Act
    const nullHtml = renderToStaticMarkup(<UserMenu user={null} />);
    const undefinedHtml = renderToStaticMarkup(<UserMenu />);

    // Assert
    expect(nullHtml).toBe("");
    expect(undefinedHtml).toBe("");
  });

  it("test_should_render_avatar_image_when_user_image_is_set", () => {
    // Arrange
    const user = {
      id: "user-1",
      name: "Ada Lovelace",
      email: "ada@example.com",
      image: "https://avatars.githubusercontent.com/u/1?v=4",
    };

    // Act
    const html = renderToStaticMarkup(<UserMenu user={user} />);

    // Assert
    expect(html).toContain('aria-label="Account menu"');
    expect(html).toContain("<img");
    expect(html).toContain("Ada Lovelace");
  });

  it("test_should_render_fallback_svg_without_img_when_user_image_is_null", () => {
    // Arrange
    const user = {
      id: "user-2",
      name: "Grace Hopper",
      email: "grace@example.com",
      image: null,
    };

    // Act
    const html = renderToStaticMarkup(<UserMenu user={user} />);

    // Assert
    expect(html).toContain('aria-label="Account menu"');
    expect(html).toContain("<svg");
    expect(html).not.toContain("<img");
  });
});
