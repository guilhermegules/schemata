import { notFound } from "next/navigation";
import { ExcalidrawWrapper } from "@/components/ExcalidrawWrapper";
import { diagramService } from "@/lib/diagram-service";
import { getNotionPageDetail, isValidNotionId } from "@/lib/notion";

export const dynamic = "force-dynamic";

export default async function EmbedPage({ params }: { params: Promise<{ diagramId: string }> }) {
  const { diagramId } = await params;
  let diagram = await diagramService.getById(diagramId);

  if (!diagram && isValidNotionId(diagramId)) {
    diagram = await diagramService.getByNotionPageId(diagramId);
    if (!diagram) {
      try {
        const pageDetail = await getNotionPageDetail(diagramId);
        diagram = await diagramService.create({
          title: `${pageDetail.page.title} Architecture`,
          notionPageId: diagramId,
          elements: pageDetail.excalidrawData?.elements,
          appState: pageDetail.excalidrawData?.appState,
        });
      } catch {
        notFound();
      }
    }
  }

  if (!diagram) {
    notFound();
  }

  if (isValidNotionId(diagram.notionPageId)) {
    try {
      const pageDetail = await getNotionPageDetail(diagram.notionPageId);
      if (pageDetail.excalidrawData !== undefined) {
        diagram =
          (await diagramService.update(diagram.id, {
            elements: pageDetail.excalidrawData.elements,
            appState: pageDetail.excalidrawData.appState,
          })) ?? diagram;
      }
    } catch {
      void 0;
    }
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-white dark:bg-zinc-950">
      <ExcalidrawWrapper
        diagramId={diagram.id}
        notionPageId={diagram.notionPageId}
        initialElements={diagram.elements}
        initialAppState={diagram.appState}
        isReadOnly={false}
      />
    </div>
  );
}
