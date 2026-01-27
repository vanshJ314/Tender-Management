import { GoNoGoStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDirector } from "@/lib/authorize";
import { logAudit } from "@/lib/audit";
import { updateTenderSchema } from "@/lib/validators/tender";
import { requireAuth } from "@/lib/authorize";

/**
 * GET /api/tenders/:id
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();

    // Next.js 16 requires params to be awaited
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json({ error: "Missing tender id" }, { status: 400 });
    }

    const tender = await prisma.tender.findUnique({
      where: { id },
      include: {
        searchBy: true,
        documents: true,
      },
    });

    if (!tender) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    return NextResponse.json(tender);
  } catch (err: any) {
    console.error("Tender GET error:", err);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

/**
 * PUT /api/tenders/:id
 */
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = (await requireAuth()) as {
      id: string;
      role: string;
    };

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json({ error: "Missing tender id" }, { status: 400 });
    }

    const body = await req.json();

    const parsed = updateTenderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.tender.findUnique({
      where: { id },
      include: { documents: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    const data = parsed.data;

    // --------------------
    // DATE HANDLING
    // --------------------

    const publishDate =
      data.tenderPublishDate !== undefined
        ? data.tenderPublishDate
          ? new Date(data.tenderPublishDate)
          : null
        : existing.tenderPublishDate;

    const searchDate =
      data.searchDate !== undefined
        ? new Date(data.searchDate)
        : existing.searchDate;

    const submissionDeadline =
      data.submissionDeadline !== undefined
        ? new Date(data.submissionDeadline)
        : existing.submissionDeadline;

    const status = data.goNoGoStatus ?? existing.goNoGoStatus;
    const qualification =
      data.qualificationStatus ?? existing.qualificationStatus;
    const tenderNumber = data.tenderNumber ?? existing.tenderNumber;

    // --------------------
    // DATE VALIDATION
    // --------------------

    if (publishDate && searchDate < publishDate) {
      return NextResponse.json(
        { error: "Search date cannot be before publish date" },
        { status: 400 }
      );
    }

    if (submissionDeadline <= searchDate) {
      return NextResponse.json(
        { error: "Submission deadline must be after search date" },
        { status: 400 }
      );
    }

    // --------------------
    // WORKFLOW RULES
    // --------------------

    // if (status === "BIDDING" && !qualification) {
    //   return NextResponse.json(
    //     { error: "Qualification status is required for BIDDING" },
    //     { status: 400 }
    //   );
    // }

    // if (status === "SUBMITTED" && !tenderNumber) {
    //   return NextResponse.json(
    //     { error: "Tender number is required for SUBMITTED" },
    //     { status: 400 }
    //   );
    // }

    // if (
    //   (status === "EVALUATE" || status === "SUBMITTED") &&
    //   existing.documents.length === 0
    // ) {
    //   return NextResponse.json(
    //     { error: "At least one document is required" },
    //     { status: 400 }
    //   );
    // }

    // --------------------
    // DIRECTOR ENFORCEMENT
    // --------------------

    // Normalize role comparison to be robust against casing differences.
    if (
      (status === GoNoGoStatus.GO || status === GoNoGoStatus.NO_GO) &&
      String(user.role).toUpperCase() !== "DIRECTOR"
    ) {
      return NextResponse.json(
        { error: "Only Directors can set GO or NO-GO status" },
        { status: 403 }
      );
    }

    // --------------------
    // UPDATE
    // --------------------

    const updated = await prisma.tender.update({
      where: { id },
      data: {
        // spread everything EXCEPT problematic fields
        companyName: data.companyName ?? existing.companyName,
        tenderSubject: data.tenderSubject ?? existing.tenderSubject,
        tenderNumber: data.tenderNumber ?? existing.tenderNumber,
        location: data.location ?? existing.location,
        categories: data.categories ?? existing.categories,
        remarks1: data.remarks1 ?? existing.remarks1,
        remarks2: data.remarks2 ?? existing.remarks2,
        remarks3: data.remarks3 ?? existing.remarks3,
        remarks4: data.remarks4 ?? existing.remarks4,

        tenderPublishDate: publishDate,
        searchDate,
        submissionDeadline,

        // ✅ FIXES START HERE

        // GO / NO-GO → allow NULL (Select Status)
        goNoGoStatus:
          data.goNoGoStatus === undefined
            ? existing.goNoGoStatus
            : data.goNoGoStatus || null,

        // Qualification → allow NULL
        qualificationStatus:
          data.qualificationStatus === undefined
            ? existing.qualificationStatus
            : data.qualificationStatus || null,

        // Allotted Director → allow NULL (clear selection)
        allottedDirectorCode:
          data.allottedDirectorCode === undefined
            ? existing.allottedDirectorCode
            : data.allottedDirectorCode || null,
      },
    });

    // --------------------
    // AUDIT LOG
    // --------------------

    try {
      await logAudit(
        "Tender",
        id,           // entityId — use the id we awaited from params
        "UPDATE",
        existing,     // oldData snapshot
        updated,      // newData snapshot
        user.id,      // changedBy
        id            // tenderId relation (helps linking audit rows)
      );
    } catch (auditErr) {
      // log but do not fail the API if audit writing fails
      console.error("Audit logging failed (non-fatal):", auditErr);
    }


    return NextResponse.json(updated);
  } catch (err: any) {
    console.error("Tender update error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

/**
 * DELETE /api/tenders/:id
 * Director-only permanent delete with audit snapshot
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireDirector();
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json({ error: "Missing tender id" }, { status: 400 });
    }

    const tender = await prisma.tender.findUnique({
      where: { id },
      include: {
        documents: true,
      },
    });

    if (!tender) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    // Audit snapshot BEFORE delete
    await logAudit(
      "Tender",
      tender.id,
      "DELETE",
      tender,
      null,
      user.id,
      tender.id
    );


    // Hard delete (documents will cascade via onDelete: Cascade)
    await prisma.tender.delete({
      where: { id: tender.id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Tender DELETE error:", error);
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error.message.includes("Forbidden")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
