import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authorize";
import { logAudit } from "@/lib/audit";
import { createTenderSchema } from "@/lib/validators/tender";
import { GoNoGoStatus } from "@prisma/client";

/**
 * GET /api/tenders
 * List tenders (Excel-like)
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") || 1);
    const limit = Number(searchParams.get("limit") || 20);
    const status = searchParams.get("status");

    const where: any = {
      isActive: true,
    };

    if (status && Object.values(GoNoGoStatus).includes(status as GoNoGoStatus)) {
      where.goNoGoStatus = status;
    }

    // Directors see only their allotted tenders
    if (user.role === "DIRECTOR") {
      where.allottedDirectorCode = user.directorCode;
    }

    const [items, total] = await Promise.all([
      prisma.tender.findMany({
        where,
        orderBy: { submissionDeadline: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          searchBy: true,
          documents: true,
        },
      }),
      prisma.tender.count({ where }),
    ]);

    return NextResponse.json({
      items,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

/**
 * POST /api/tenders
 * Create tender
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();

    const parsed = createTenderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const publishDate = data.tenderPublishDate
      ? new Date(data.tenderPublishDate)
      : null;

    const searchDate = new Date(data.searchDate);
    const submissionDeadline = new Date(data.submissionDeadline);

    // --------------------
    // DATE RULES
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
    // CREATE (no workflow restrictions)
    // --------------------

    const tender = await prisma.tender.create({
      data: {
        tenderPublishDate: publishDate,
        searchDate,
        submissionDeadline,

        companyName: data.companyName,
        tenderSubject: data.tenderSubject,
        tenderNumber: data.tenderNumber ?? null,
        location: data.location ?? null,

        // ✅ Required relation
        searchBy: {
          connect: { id: user.id },
        },

        // ✅ Required enum (fallback default)
        goNoGoStatus: data.goNoGoStatus ?? "MAYBE",

        // ✅ Optional enum
        qualificationStatus: data.qualificationStatus ?? null,

        // ✅ Optional relation
        ...(data.allottedDirectorCode
          ? {
              allottedDirector: {
                connect: { directorCode: data.allottedDirectorCode },
              },
            }
          : {}),

        remarks1: data.remarks1 ?? null,
        remarks2: data.remarks2 ?? null,
        remarks3: data.remarks3 ?? null,
        remarks4: data.remarks4 ?? null,
      },
    });




    await logAudit("Tender", tender.id, "CREATE", null, tender, user.id);

    return NextResponse.json(tender);
  } catch (err) {
    console.error("Tender create error:", err);
    return NextResponse.json(
      { error: "Failed to create tender" },
      { status: 500 }
    );
  }
}
