import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAuthorizedSession, type MinimalSession, toSessionUser } from "@/lib/auth-guard";
import { getUserNotionCredentials } from "@/lib/notion-credentials";
import type { SessionUser } from "@/types/auth";
import type { NotionCredentials } from "@/types/notion-credentials";

export interface OptionalRouteSession {
  session: MinimalSession | null;
  user: SessionUser | null;
  isAuthenticated: boolean;
  userCredentials: NotionCredentials | null;
}

export interface RequiredPageSession {
  session: MinimalSession;
  user: SessionUser | null;
}

export interface RequiredNotionRouteSession {
  user: SessionUser | null;
  userCredentials: NotionCredentials;
}

export async function getOptionalRouteSession(): Promise<OptionalRouteSession> {
  let session: MinimalSession | null = null;
  try {
    session = await auth();
  } catch {
    session = null;
  }

  const isAuthenticated = isAuthorizedSession(session);
  const user = toSessionUser(session);
  const userCredentials = await getUserNotionCredentials(session?.user?.id);

  return {
    session,
    user,
    isAuthenticated,
    userCredentials,
  };
}

export async function requirePageSession(callbackPath: string): Promise<RequiredPageSession> {
  const encodedCallback = encodeURIComponent(callbackPath);

  let session: MinimalSession | null = null;
  try {
    session = await auth();
  } catch {
    redirect(`/login?error=Configuration&callbackUrl=${encodedCallback}`);
  }

  if (!isAuthorizedSession(session) || !session) {
    redirect(`/login?callbackUrl=${encodedCallback}`);
  }

  return {
    session,
    user: toSessionUser(session),
  };
}

export async function requireNotionRouteSession(
  callbackPath: string
): Promise<RequiredNotionRouteSession> {
  const encodedCallback = encodeURIComponent(callbackPath);
  const { session, user } = await requirePageSession(callbackPath);

  const userCredentials = await getUserNotionCredentials(session.user?.id);
  if (!userCredentials) {
    redirect(`/setup/notion?callbackUrl=${encodedCallback}`);
  }

  return {
    user,
    userCredentials,
  };
}
