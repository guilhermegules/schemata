import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAuthorizedSession } from "@/lib/auth-guard";
import { uploadBinaryAsset } from "@/lib/gcs";

export async function POST(req: Request) {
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
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const diagramId = formData.get("diagramId") as string | null;

    if (!file || !diagramId) {
      return NextResponse.json({ error: "Missing file or diagramId" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const asset = await uploadBinaryAsset({
      buffer,
      mimeType: file.type || "application/octet-stream",
      originalFilename: file.name,
      diagramId,
    });

    return NextResponse.json(asset, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to upload asset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
