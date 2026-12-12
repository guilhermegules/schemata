import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { getDashboardSettings, updateDashboardSettings } from "@/lib/dashboard-settings";
import { isRecord } from "@/utils/type-guards";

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
  const authResult = await requireApiSession();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }

  try {
    const body: unknown = await req.json();
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Invalid payload: must be an object" }, { status: 400 });
    }

    if (
      body.visiblePageIds !== null &&
      body.visiblePageIds !== undefined &&
      !Array.isArray(body.visiblePageIds)
    ) {
      return NextResponse.json(
        { error: "visiblePageIds must be an array of strings or null" },
        { status: 400 }
      );
    }

    const visiblePageIds = Array.isArray(body.visiblePageIds)
      ? body.visiblePageIds.filter((id): id is string => typeof id === "string")
      : null;

    const updated = await updateDashboardSettings({ visiblePageIds });
    return NextResponse.json(updated, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update dashboard settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
