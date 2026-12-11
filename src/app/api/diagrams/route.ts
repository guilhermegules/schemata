import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { diagramService } from "@/lib/diagram-service";

export async function POST(req: Request) {
  const authResult = await requireApiSession();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }

  try {
    const body = await req.json();
    const diagram = await diagramService.create(body);
    return NextResponse.json(diagram, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create diagram";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
