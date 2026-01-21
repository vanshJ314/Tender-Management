// import { NextRequest, NextResponse } from "next/server";
// import { requireAuth } from "@/lib/authorize";
// import { prisma } from "@/lib/prisma";

// export async function GET(
//   req: NextRequest,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     await requireAuth();

//     const docs = await prisma.document.findMany({
//       where: { tenderId: params.id },
//       orderBy: { uploadedAt: "desc" },
//     });

//     return NextResponse.json(docs);
//   } catch (err) {
//     console.error("List docs error:", err);
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   }
// }
// app/api/tenders/[id]/documents/list/route.ts
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/authorize";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, context: { params: any }) {
  try {
    await requireAuth();
    const params = await context.params;
    const id = params?.id;
    if (!id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const docs = await prisma.document.findMany({
      where: { tenderId: id },
      orderBy: { uploadedAt: "desc" },
    });

    return NextResponse.json(docs);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
