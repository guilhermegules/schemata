import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { uploadBinaryAsset } from "@/lib/gcs";

export async function POST(req: Request) {
  const authResult = await requireApiSession();
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const diagramId = formData.get("diagramId");

    if (!(file instanceof File) || typeof diagramId !== "string" || diagramId.length === 0) {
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
