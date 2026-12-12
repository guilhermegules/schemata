import { redirect } from "next/navigation";
import { Login } from "@/components/Login";
import { auth, getSafeCallbackUrl, isAuthConfigured, isAuthorizedSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{
    callbackUrl?: string;
    error?: string;
    loggedOut?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackUrl = getSafeCallbackUrl(params.callbackUrl);

  if (!isAuthConfigured()) {
    return <Login callbackUrl={callbackUrl} error="Configuration" />;
  }

  let session = null;
  try {
    session = await auth();
  } catch {
    return <Login callbackUrl={callbackUrl} error="Configuration" />;
  }

  if (isAuthorizedSession(session)) {
    redirect(callbackUrl);
  }

  return (
    <Login callbackUrl={callbackUrl} error={params.error} loggedOut={params.loggedOut === "1"} />
  );
}
