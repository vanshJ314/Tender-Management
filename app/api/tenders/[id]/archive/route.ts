import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorize-action"; // ✅ central permission layer
import { logAudit } from "@/lib/audit";

/**
 * PATCH /api/tenders/:id/archive
 * Excel-style archive (no deletion)
 * Analyst + Director allowed
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // ✅ Centralized permission enforcement
    const user = await requirePermission("TENDER_ARCHIVE");

    // Next.js App Router params must be awaited
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json({ error: "Missing tender id" }, { status: 400 });
    }

    const tender = await prisma.tender.findUnique({
      where: { id },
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
      where: { id },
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
      user.id,
      tender.id
    );



    return NextResponse.json(archivedTender);
  } catch (error: any) {
    console.error("Archive tender error:", error);

    if (error.message?.includes("Unauthorized")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (error.message?.includes("Forbidden")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
