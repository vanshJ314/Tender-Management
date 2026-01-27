import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authorize";
import { logAudit } from "@/lib/audit";
import { createTenderSchema } from "@/lib/validators/tender";
import { GoNoGoStatus } from "@prisma/client";

/**
 * GET /api/tenders
 * List tenders (Excel-like)
 * Query params supported:
 *  - q: text search (companyName, tenderSubject, tenderNumber)
 *  - status: GoNoGoStatus
 *  - director: allottedDirectorCode (GB/MS/PA/SM) — ignored for Director users (they only see their own)
 *  - page, limit
 *  - active: "true" | "false" (default: true) - filter isActive
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    // Ensure we have a usable id (TypeScript-safe and runtime-guard)
    const userId = (user as any)?.id as string | undefined;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }


    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") || 1);
    const limit = Number(searchParams.get("limit") || 20);
    const status = searchParams.get("status");
    const q = searchParams.get("q") || "";
    const directorParam = searchParams.get("director");
    const activeParam = searchParams.get("active");

    // determine isActive filter: default true
    let isActiveFilter: boolean | undefined = true;
    if (activeParam === "true") isActiveFilter = true;
    else if (activeParam === "false") isActiveFilter = false;
    else isActiveFilter = true;

    const where: any = {
      AND: [] as any[],
    };

    // isActive filter
    if (typeof isActiveFilter === "boolean") {
      where.AND.push({ isActive: isActiveFilter });
    }

    // text search
    if (q && q.trim().length > 0) {
      where.AND.push({
        OR: [
          { companyName: { contains: q, mode: "insensitive" } },
          { tenderSubject: { contains: q, mode: "insensitive" } },
          { tenderNumber: { contains: q, mode: "insensitive" } },
        ],
      });
    }

    // status filter (validated)
    if (status && Object.values(GoNoGoStatus).includes(status as GoNoGoStatus)) {
      where.AND.push({ goNoGoStatus: status });
    }

    // // director filter: if caller is Director, they only see their directorCode tenders
    // if (String(user.role).toUpperCase() === "DIRECTOR") {
    //   // ensure directorCode exists on user
    //   if (user.directorCode) {
    //     where.AND.push({ allottedDirectorCode: user.directorCode });
    //   } else {
    //     // Director without a directorCode — return empty
    //     where.AND.push({ allottedDirectorCode: null });
    //   }
    // } else if (directorParam) {
    //   // non-director may filter by director param
    //   where.AND.push({ allottedDirectorCode: directorParam });
    // }
    // director filter (optional, for UI filtering only)
    if (directorParam) {
      where.AND.push({ allottedDirectorCode: directorParam });
    }

    // clean up where: if no conditions added, use {}
    const finalWhere = where.AND.length > 0 ? where : {};

    const [items, total] = await Promise.all([
      prisma.tender.findMany({
        where: finalWhere,
        orderBy: { submissionDeadline: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          searchBy: true,
          documents: true,
        },
      }),
      prisma.tender.count({ where: finalWhere }),
    ]);

    return NextResponse.json({
      items,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    console.error("Tenders GET error:", err);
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

    // Ensure we have a usable id (TypeScript-safe and runtime-guard)
    const userId = (user as any)?.id as string | undefined;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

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
          connect: { id: userId },
        },

        // ✅ Required enum (fallback default)
        goNoGoStatus: data.goNoGoStatus ?? null,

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

    await logAudit(
      "Tender",
      tender.id,
      "CREATE",
      null,
      tender,
      userId,
      tender.id
    );

    return NextResponse.json(tender);
  } catch (err) {
    console.error("Tender create error:", err);
    return NextResponse.json(
      { error: "Failed to create tender" },
      { status: 500 }
    );
  }
}
