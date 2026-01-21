import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authorize";

/**
 * GET /api/users
 * Returns ONLY active analysts (directors are excluded)
 */
export async function GET() {
  try {
    await requireAuth();

    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        role: "ANALYST", // ✅ enforce analyst-only
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(users);
  } catch (err: any) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

/**
 * POST /api/users
 * Admin-only user creation (optional — keep as-is for now)
 */
export async function POST(req: NextRequest) {
  try {
    await requireAuth();
    const body = await req.json();
    const { name, email, password, role, directorCode } = body;

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const hashed = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        role,
        directorCode: directorCode || null,
        isActive: true,
      },
      select: { id: true, name: true, email: true, role: true, directorCode: true },
    });

    return NextResponse.json(user);
  } catch (err: any) {
    console.error("User create error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
