import { NotionConnectView } from "@/components/NotionConnectView";
import { getSafeCallbackUrl } from "@/lib/auth-guard";
import { getUserNotionCredentials, maskNotionApiKey } from "@/lib/notion-credentials";
import { requirePageSession } from "@/lib/route-session";

export const dynamic = "force-dynamic";

interface NotionSetupPageProps {
  searchParams: Promise<{
    callbackUrl?: string;
  }>;
}

export default async function NotionSetupPage({ searchParams }: NotionSetupPageProps) {
  const [params, { session, user }] = await Promise.all([
    searchParams,
    requirePageSession("/setup/notion"),
  ]);
  const callbackUrl = getSafeCallbackUrl(params.callbackUrl);

  const credentials = await getUserNotionCredentials(session.user?.id);

  return (
    <NotionConnectView
      user={user}
      callbackUrl={callbackUrl}
      initialConfigured={Boolean(credentials)}
      initialDatabaseId={credentials?.databaseId ?? ""}
      initialMaskedApiKey={credentials ? maskNotionApiKey(credentials.apiKey) : undefined}
    />
  );
}
