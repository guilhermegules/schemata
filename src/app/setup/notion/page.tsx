import { redirect } from "next/navigation";
import { NotionConnectView } from "@/components/NotionConnectView";
import { auth, getSafeCallbackUrl, isAuthorizedSession, toSessionUser } from "@/lib/auth";
import { getUserNotionCredentials, maskNotionApiKey } from "@/lib/notion-credentials";

export const dynamic = "force-dynamic";

interface NotionSetupPageProps {
  searchParams: Promise<{
    callbackUrl?: string;
  }>;
}

export default async function NotionSetupPage({ searchParams }: NotionSetupPageProps) {
  const params = await searchParams;
  const callbackUrl = getSafeCallbackUrl(params.callbackUrl);

  let session = null;
  try {
    session = await auth();
  } catch {
    redirect("/login?error=Configuration&callbackUrl=%2Fsetup%2Fnotion");
  }

  if (!isAuthorizedSession(session)) {
    redirect("/login?callbackUrl=%2Fsetup%2Fnotion");
  }

  const credentials = await getUserNotionCredentials(session?.user?.id);

  return (
    <NotionConnectView
      user={toSessionUser(session)}
      callbackUrl={callbackUrl}
      initialConfigured={Boolean(credentials)}
      initialDatabaseId={credentials?.databaseId ?? ""}
      initialMaskedApiKey={credentials ? maskNotionApiKey(credentials.apiKey) : undefined}
    />
  );
}
