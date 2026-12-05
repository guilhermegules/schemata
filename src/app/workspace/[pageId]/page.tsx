import { notFound } from "next/navigation";
import { WorkspaceLayout } from "@/components/WorkspaceLayout";
import { diagramService } from "@/lib/diagram-service";
import { getNotionPageDetail } from "@/lib/notion";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params;

  try {
    const pageDetail = await getNotionPageDetail(pageId);
    let diagram = await diagramService.getByNotionPageId(pageId);

    if (!diagram) {
      diagram = await diagramService.create({
        title: `${pageDetail.page.title} Architecture`,
        notionPageId: pageId,
        elements: pageDetail.excalidrawData?.elements,
        appState: pageDetail.excalidrawData?.appState,
      });
    } else if (pageDetail.excalidrawData !== undefined) {
      diagram =
        (await diagramService.update(diagram.id, {
          elements: pageDetail.excalidrawData.elements,
          appState: pageDetail.excalidrawData.appState,
        })) ?? diagram;
    }

    return <WorkspaceLayout pageDetail={pageDetail} diagram={diagram} />;
  } catch {
    notFound();
  }
}
