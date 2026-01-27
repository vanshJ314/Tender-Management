// src/app/api/tenders/[id]/unarchive/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDirector } from "@/lib/authorize";
import { logAudit } from "@/lib/audit";

/**
 * PATCH /api/tenders/:id/unarchive
 * Restore archived tender
 * Director only
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireDirector();

    // Must await params in App Router
    const { id } = await context.params;

    const tender = await prisma.tender.findUnique({
      where: { id },
    });

    if (!tender) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    if (tender.isActive) {
      return NextResponse.json(
        { error: "Tender is already active" },
        { status: 400 }
      );
    }

    const restoredTender = await prisma.tender.update({
      where: { id },
      data: {
        isActive: true,
        archivedAt: null,
        archivedById: null,
      },
    });

    // Log audit — logAudit is now safe and non-fatal
    await logAudit(
      "Tender",
      tender.id,
      "UNARCHIVE",
      tender,
      restoredTender,
      user.id,
      tender.id
    );

    return NextResponse.json(restoredTender);
  } catch (error: any) {
    // helpful debug info in server console
    console.error("UNARCHIVE ROUTE ERROR:", error);

    if (error?.message?.includes("Unauthorized")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (error?.message?.includes("Forbidden")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
