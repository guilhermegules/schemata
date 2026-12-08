import ReactDOMServer from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NotionReaderView } from "@/components/NotionReaderView";
import type { NotionReaderViewProps } from "@/types/notion-reader";

function buildProps(overrides: Partial<NotionReaderViewProps> = {}): NotionReaderViewProps {
  return {
    pageIcon: "📄",
    title: "Architecture Spec",
    markdown: "# Spec",
    saveStatus: "idle",
    hasWarning: false,
    syncStatus: "idle",
    syncMessage: "",
    canSync: false,
    onTitleChange: () => {},
    onMarkdownChange: () => {},
    onManualSave: () => {},
    onSyncToNotion: () => {},
    ...overrides,
  };
}

describe("NotionReaderView Presenter", () => {
  it("test_should_render_save_status_indicators_and_action_buttons", () => {
    const savingHtml = ReactDOMServer.renderToString(
      <NotionReaderView {...buildProps({ saveStatus: "saving" })} />
    );
    const savedHtml = ReactDOMServer.renderToString(
      <NotionReaderView {...buildProps({ saveStatus: "saved" })} />
    );
    const unsavedHtml = ReactDOMServer.renderToString(
      <NotionReaderView {...buildProps({ saveStatus: "unsaved" })} />
    );
    const errorHtml = ReactDOMServer.renderToString(
      <NotionReaderView {...buildProps({ saveStatus: "error" })} />
    );

    expect(savingHtml).toContain("Saving");
    expect(savedHtml).toContain("Saved");
    expect(unsavedHtml).toContain(">Save<");
    expect(errorHtml).toContain(">Retry<");
  });

  it("test_should_render_sync_button_state_and_status_banner_styling", () => {
    const syncingHtml = ReactDOMServer.renderToString(
      <NotionReaderView {...buildProps({ canSync: true, syncStatus: "syncing" })} />
    );
    const syncedHtml = ReactDOMServer.renderToString(
      <NotionReaderView
        {...buildProps({
          canSync: true,
          syncStatus: "synced",
          syncMessage: "Embed updated successfully on Notion page.",
        })}
      />
    );
    const errorHtml = ReactDOMServer.renderToString(
      <NotionReaderView
        {...buildProps({
          canSync: true,
          syncStatus: "error",
          syncMessage: "Error syncing embed to Notion.",
        })}
      />
    );

    expect(syncingHtml).toContain("Syncing...");
    expect(syncingHtml).toContain("disabled");
    expect(syncedHtml).toContain("bg-emerald-50");
    expect(syncedHtml).toContain("Embed updated successfully on Notion page.");
    expect(errorHtml).toContain("bg-red-50");
    expect(errorHtml).toContain("Error syncing embed to Notion.");
  });
});
