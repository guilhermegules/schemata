import { notFound } from "next/navigation";
import { ExcalidrawWrapper } from "@/components/ExcalidrawWrapper";
import { auth } from "@/lib/auth";
import { isAuthorizedSession } from "@/lib/auth-guard";
import { diagramService } from "@/lib/diagram-service";
import { getNotionPageDetail, isValidNotionId } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";

export const dynamic = "force-dynamic";

export default async function EmbedPage({ params }: { params: Promise<{ diagramId: string }> }) {
  const { diagramId } = await params;

  let session = null;
  try {
    session = await auth();
  } catch {
    session = null;
  }

  const userCredentials = await getUserNotionCredentials(session?.user?.id);
  let diagram = await diagramService.getById(diagramId);

  if (!diagram && isValidNotionId(diagramId)) {
    diagram = await diagramService.getByNotionPageId(diagramId);
    if (!diagram) {
      try {
        const pageDetail = await getNotionPageDetail(diagramId, userCredentials ?? undefined);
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
      const pageDetail = await getNotionPageDetail(
        diagram.notionPageId,
        userCredentials ?? undefined
      );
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
        isReadOnly={!isAuthorizedSession(session)}
      />
    </div>
  );
}
