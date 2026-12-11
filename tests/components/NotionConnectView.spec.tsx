import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/app/actions/auth", () => ({
  signOutUser: vi.fn(),
}));

import { NotionConnectView } from "@/components/NotionConnectView";

const SAMPLE_USER = {
  id: "user-1",
  name: "Ada Lovelace",
  email: "ada@example.com",
  image: "https://avatars.githubusercontent.com/u/1?v=4",
};

describe("NotionConnectView component", () => {
  it("renders unconfigured state with Verify & Connect Notion button and no Disconnect button", () => {
    // Arrange & Act
    const html = renderToStaticMarkup(
      <NotionConnectView
        user={SAMPLE_USER}
        callbackUrl="/"
        initialConfigured={false}
        initialDatabaseId=""
      />
    );

    // Assert
    expect(html).toContain("Verify &amp; Connect Notion");
    expect(html).not.toContain("Update Notion Connection");
    expect(html).not.toContain("Disconnect");
    expect(html).toContain('type="password"');
  });

  it("renders connected state with masked key, Update Notion Connection, and Disconnect button", () => {
    // Arrange & Act
    const html = renderToStaticMarkup(
      <NotionConnectView
        user={SAMPLE_USER}
        callbackUrl="/workspace/page-1"
        initialConfigured={true}
        initialDatabaseId="1234567890abcdef1234567890abcdef"
        initialMaskedApiKey="ntn_••••9876"
      />
    );

    // Assert
    expect(html).toContain("ntn_••••9876");
    expect(html).toContain("Update Notion Connection");
    expect(html).toContain("Disconnect");
    expect(html).not.toContain("Verify &amp; Connect Notion");
    expect(html).toContain("1234567890abcdef1234567890abcdef");
  });
});
