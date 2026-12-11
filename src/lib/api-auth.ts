import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAuthorizedSession, type MinimalSession } from "@/lib/auth-guard";

export type ApiSessionResult =
  | { session: MinimalSession; errorResponse?: never }
  | { session?: never; errorResponse: NextResponse };

export type ApiUserIdResult =
  | { userId: string; errorResponse?: never }
  | { userId?: never; errorResponse: NextResponse };

export async function getOptionalApiSession(): Promise<MinimalSession | null> {
  try {
    return (await auth()) as MinimalSession | null;
  } catch {
    return null;
  }
}

export async function requireApiSession(): Promise<ApiSessionResult> {
  let session: MinimalSession | null = null;
  try {
    session = (await auth()) as MinimalSession | null;
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication service unavailable" },
        { status: 500 }
      ),
    };
  }

  if (!isAuthorizedSession(session) || !session) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { session };
}

export async function requireApiUserId(): Promise<ApiUserIdResult> {
  const result = await requireApiSession();
  if (result.errorResponse) {
    return { errorResponse: result.errorResponse };
  }

  const userId = result.session.user?.id;
  if (!userId) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { userId };
}
