import { redirect } from "next/navigation";
import { LoginView } from "@/components/LoginView";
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
    return <LoginView callbackUrl={callbackUrl} error="Configuration" />;
  }

  let session = null;
  try {
    session = await auth();
  } catch {
    return <LoginView callbackUrl={callbackUrl} error="Configuration" />;
  }

  if (isAuthorizedSession(session)) {
    redirect(callbackUrl);
  }

  return (
    <LoginView
      callbackUrl={callbackUrl}
      error={params.error}
      loggedOut={params.loggedOut === "1"}
    />
  );
}
