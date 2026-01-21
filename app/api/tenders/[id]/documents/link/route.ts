// src/app/api/tenders/[id]/documents/link/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authorize";
import { logAudit } from "@/lib/audit";

/**
 * POST /api/tenders/:id/documents/link
 * Body: { fileName, fileUrl }
 * Creates a Document record referencing an external link (Drive / other).
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth();

    const body = await req.json();
    const { fileName, fileUrl } = body || {};

    if (!fileName || !fileUrl) {
      return NextResponse.json({ error: "fileName and fileUrl required" }, { status: 400 });
    }

    // Verify tender exists
    const tender = await prisma.tender.findUnique({ where: { id: params.id } });
    if (!tender) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    const doc = await prisma.document.create({
      data: {
        tenderId: params.id,
        fileName,
        fileUrl,
        uploadedById: user.id,
      },
    });

    await logAudit("Document", doc.id, "LINK_ADD", null, doc, user.id);

    return NextResponse.json(doc);
  } catch (err: any) {
    console.error("Add link error", err);
    if (err.message && err.message.includes("Unauthorized")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
