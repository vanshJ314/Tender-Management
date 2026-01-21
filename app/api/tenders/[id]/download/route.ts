import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authorize";
import { storage } from "@/lib/gcs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuth();

    const doc = await prisma.document.findUnique({
      where: { id: params.id },
    });

    if (!doc) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const bucketName = process.env.GCS_BUCKET_NAME!;
    // fileUrl stored as gs://bucket/path
    const filePath = doc.fileUrl.split(`${bucketName}/`)[1] || doc.fileUrl.replace(`gs://${bucketName}/`, "");

    const file = storage.bucket(bucketName).file(filePath);

    const [url] = await file.getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
    });

    return NextResponse.json({ url });
  } catch (err) {
    console.error("Signed URL error:", err);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
