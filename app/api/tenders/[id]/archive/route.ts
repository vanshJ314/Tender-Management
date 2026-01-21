import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDirector } from "@/lib/authorize";
import { logAudit } from "@/lib/audit";

/**
 * PATCH /api/tenders/:id/archive
 * Excel-style archive (no deletion)
 * Director only
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireDirector();

    const tender = await prisma.tender.findUnique({
      where: { id: params.id },
    });

    if (!tender) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    if (!tender.isActive) {
      return NextResponse.json(
        { error: "Tender already archived" },
        { status: 400 }
      );
    }

    const archivedTender = await prisma.tender.update({
      where: { id: params.id },
      data: {
        isActive: false,
        archivedAt: new Date(),
        archivedById: user.id,
      },
    });

    await logAudit(
      "Tender",
      tender.id,
      "ARCHIVE",
      tender,
      archivedTender,
      user.id
    );

    return NextResponse.json(archivedTender);
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (error.message.includes("Forbidden")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
