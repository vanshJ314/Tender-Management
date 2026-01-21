// import { NextRequest, NextResponse } from "next/server";
// import { prisma } from "@/lib/prisma";
// import { requireAuth, requireDirector } from "@/lib/authorize";
// import { logAudit } from "@/lib/audit";
// import { GoNoGoStatus } from "@prisma/client";

// /**
//  * PATCH /api/tenders/:id/status
//  * Body: { status: "GO" | "NO_GO" | "MAYBE" | "EVALUATE" | "BIDDING" | "SUBMITTED" }
//  */
// export async function PATCH(
//   req: NextRequest,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     // Must be authenticated
//     const user = await requireAuth();

//     const body = await req.json();
//     const { status } = body;

//     // Validate status
//     if (!Object.values(GoNoGoStatus).includes(status)) {
//       return NextResponse.json(
//         { error: "Invalid status value" },
//         { status: 400 }
//       );
//     }

//     // Director-only enforcement
//     if (status === "GO" || status === "NO_GO") {
//       await requireDirector();
//     }

//     const tender = await prisma.tender.findUnique({
//       where: { id: params.id },
//     });

//     if (!tender) {
//       return NextResponse.json(
//         { error: "Tender not found" },
//         { status: 404 }
//       );
//     }

//     // Business rules
//     if (status === "BIDDING" && !tender.qualificationStatus) {
//       return NextResponse.json(
//         { error: "Qualification status required for BIDDING" },
//         { status: 400 }
//       );
//     }

//     if (status === "SUBMITTED" && !tender.tenderNumber) {
//       return NextResponse.json(
//         { error: "Tender number required for SUBMITTED" },
//         { status: 400 }
//       );
//     }

//     if (status === "EVALUATE") {
//       const docsCount = await prisma.document.count({
//         where: { tenderId: tender.id },
//       });

//       if (docsCount === 0) {
//         return NextResponse.json(
//           { error: "At least one document required for evaluation" },
//           { status: 400 }
//         );
//       }
//     }

//     const oldData = tender;

//     const updatedTender = await prisma.tender.update({
//       where: { id: params.id },
//       data: {
//         goNoGoStatus: status,
//       },
//     });

//     // Audit log
//     await logAudit(
//       "Tender",
//       tender.id,
//       "STATUS_CHANGE",
//       oldData,
//       updatedTender,
//       user.id
//     );

//     return NextResponse.json(updatedTender);
//   } catch (error: any) {
//     console.error("Status update error:", error.message);

//     if (error.message.includes("Unauthorized")) {
//       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//     }

//     if (error.message.includes("Forbidden")) {
//       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//     }

//     return NextResponse.json(
//       { error: "Internal Server Error" },
//       { status: 500 }
//     );
//   }
// }


import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireDirector } from "@/lib/authorize";
import { logAudit } from "@/lib/audit";
import { GoNoGoStatus } from "@prisma/client";

/**
 * PATCH /api/tenders/:id/status
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { status } = body;

    if (!Object.values(GoNoGoStatus).includes(status)) {
      return NextResponse.json(
        { error: "Invalid status value" },
        { status: 400 }
      );
    }

    // Director-only enforcement
    if (status === "GO" || status === "NO_GO") {
      await requireDirector();
    }

    const tender = await prisma.tender.findUnique({
      where: { id: params.id },
      include: { documents: true },
    });

    if (!tender) {
      return NextResponse.json({ error: "Tender not found" }, { status: 404 });
    }

    // --------------------
    // WORKFLOW RULES
    // --------------------

    if (status === "BIDDING" && !tender.qualificationStatus) {
      return NextResponse.json(
        { error: "Qualification status is required for BIDDING" },
        { status: 400 }
      );
    }

    if (status === "SUBMITTED" && !tender.tenderNumber) {
      return NextResponse.json(
        { error: "Tender number is required for SUBMITTED" },
        { status: 400 }
      );
    }

    if (
      (status === "EVALUATE" || status === "SUBMITTED") &&
      tender.documents.length === 0
    ) {
      return NextResponse.json(
        { error: "At least one document is required" },
        { status: 400 }
      );
    }

    // --------------------
    // UPDATE STATUS
    // --------------------

    const updated = await prisma.tender.update({
      where: { id: params.id },
      data: {
        goNoGoStatus: status,
      },
    });

    await logAudit(
      "Tender",
      tender.id,
      "STATUS_CHANGE",
      tender,
      updated,
      user.id
    );

    return NextResponse.json(updated);
  } catch (err: any) {
    console.error("Status update error:", err);

    if (err.message.includes("Forbidden")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (err.message.includes("Unauthorized")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
