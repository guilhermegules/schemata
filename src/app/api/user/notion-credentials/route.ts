import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAuthorizedSession } from "@/lib/auth-guard";
import { validateNotionCredentials } from "@/lib/notion";
import {
  clearUserNotionCredentials,
  getUserNotionCredentials,
  maskNotionApiKey,
  setUserNotionCredentials,
} from "@/lib/notion-credentials";

async function requireAuthenticatedUserId(): Promise<
  { userId: string; errorResponse?: never } | { userId?: never; errorResponse: NextResponse }
> {
  let session = null;
  try {
    session = await auth();
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication service unavailable" },
        { status: 500 }
      ),
    };
  }

  if (!isAuthorizedSession(session) || !session?.user?.id) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { userId: session.user.id };
}

export async function GET(): Promise<NextResponse> {
  const authResult = await requireAuthenticatedUserId();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }

  const credentials = await getUserNotionCredentials(authResult.userId);
  if (!credentials) {
    return NextResponse.json({ configured: false }, { status: 200 });
  }

  return NextResponse.json(
    {
      configured: true,
      databaseId: credentials.databaseId ?? "",
      maskedApiKey: maskNotionApiKey(credentials.apiKey),
    },
    { status: 200 }
  );
}

export async function POST(req: Request): Promise<NextResponse> {
  const authResult = await requireAuthenticatedUserId();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const apiKey = typeof record.apiKey === "string" ? record.apiKey.trim() : "";
  const databaseId = typeof record.databaseId === "string" ? record.databaseId.trim() : "";

  if (!apiKey) {
    return NextResponse.json({ error: "Notion API token is required." }, { status: 400 });
  }

  const validation = await validateNotionCredentials({
    apiKey,
    databaseId: databaseId || undefined,
  });

  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error || "Invalid Notion credentials" },
      { status: 400 }
    );
  }

  try {
    await setUserNotionCredentials(authResult.userId, {
      apiKey,
      databaseId: databaseId || undefined,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save Notion credentials";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json(
    {
      configured: true,
      databaseId: databaseId ?? "",
      maskedApiKey: maskNotionApiKey(apiKey),
    },
    { status: 200 }
  );
}

export async function DELETE(): Promise<NextResponse> {
  const authResult = await requireAuthenticatedUserId();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }

  await clearUserNotionCredentials();
  return NextResponse.json({ configured: false }, { status: 200 });
}
