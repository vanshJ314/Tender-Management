import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/authorize";
import { prisma } from "@/lib/prisma";
import { bucket } from "@/lib/gcs";
import { logAudit } from "@/lib/audit";
import { v4 as uuidv4 } from "uuid";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Ensure user is authenticated
    const user = await requireAuth();

    const tenderId = params?.id;
    if (!tenderId) {
      return NextResponse.json({ error: "Tender ID missing" }, { status: 400 });
    }

    // Validate tender exists
    const tender = await prisma.tender.findUnique({
      where: { id: tenderId },
    });

    if (!tender) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    // Parse multipart form
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    // Convert browser File to Node Buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Generate unique filename in GCS
    const gcsPath = `tenders/${tenderId}/${uuidv4()}-${file.name}`;
    const blob = bucket.file(gcsPath);

    // Upload to Google Cloud Storage
    await blob.save(buffer, {
      resumable: false,
      contentType: file.type || "application/octet-stream",
      metadata: {
        cacheControl: "public, max-age=31536000",
      },
    });

    // Public URL
    const fileUrl = `https://storage.googleapis.com/${process.env.GCS_BUCKET_NAME}/${gcsPath}`;

    // Save document in DB
    const doc = await prisma.document.create({
      data: {
        tenderId,
        fileName: file.name,
        fileUrl,
        uploadedById: user.id,
      },
    });

    // Audit log
    await logAudit("Document", doc.id, "UPLOAD", null, doc, user.id);

    return NextResponse.json(doc);
  } catch (error) {
    console.error("Document upload error:", error);
    return NextResponse.json(
      { error: "File upload failed" },
      { status: 500 }
    );
  }
}
