import { notFound, redirect } from "next/navigation";
import { WorkspaceLayout } from "@/components/WorkspaceLayout";
import { auth } from "@/lib/auth";
import { isAuthorizedSession, toSessionUser } from "@/lib/auth-guard";
import { diagramService } from "@/lib/diagram-service";
import { getNotionPageDetail } from "@/lib/notion";
import { getUserNotionCredentials } from "@/lib/notion-credentials";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params;
  const encodedCallback = encodeURIComponent(`/workspace/${pageId}`);

  let session = null;
  try {
    session = await auth();
  } catch {
    redirect(`/login?error=Configuration&callbackUrl=${encodedCallback}`);
  }

  if (!isAuthorizedSession(session)) {
    redirect(`/login?callbackUrl=${encodedCallback}`);
  }

  const userCredentials = await getUserNotionCredentials(session?.user?.id);
  if (!userCredentials) {
    redirect(`/setup/notion?callbackUrl=${encodedCallback}`);
  }

  try {
    const pageDetail = await getNotionPageDetail(pageId, userCredentials);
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

    return (
      <WorkspaceLayout pageDetail={pageDetail} diagram={diagram} user={toSessionUser(session)} />
    );
  } catch {
    notFound();
  }
}
