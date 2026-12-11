import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAuthorizedSession } from "@/lib/auth-guard";
import { getDashboardSettings, updateDashboardSettings } from "@/lib/dashboard-settings";

export async function GET(): Promise<NextResponse> {
  try {
    const settings = await getDashboardSettings();
    return NextResponse.json(settings, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch dashboard settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request): Promise<NextResponse> {
  let session = null;
  try {
    session = await auth();
  } catch {
    return NextResponse.json({ error: "Authentication service unavailable" }, { status: 500 });
  }
  if (!isAuthorizedSession(session)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as unknown;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid payload: must be an object" }, { status: 400 });
    }

    const payload = body as { visiblePageIds?: unknown };
    if (
      payload.visiblePageIds !== null &&
      payload.visiblePageIds !== undefined &&
      !Array.isArray(payload.visiblePageIds)
    ) {
      return NextResponse.json(
        { error: "visiblePageIds must be an array of strings or null" },
        { status: 400 }
      );
    }

    const visiblePageIds = Array.isArray(payload.visiblePageIds)
      ? payload.visiblePageIds.filter((id): id is string => typeof id === "string")
      : null;

    const updated = await updateDashboardSettings({ visiblePageIds });
    return NextResponse.json(updated, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update dashboard settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
