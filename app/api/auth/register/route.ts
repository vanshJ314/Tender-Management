// src/app/api/auth/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators/auth";
import { logAudit } from "@/lib/audit";

/**
 * POST /api/auth/register
 * Body: { name, email, password }
 *
 * Creates a new ANALYST user. Directors must be created by an admin or seed.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { name, email, password } = parsed.data;

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // Do not reveal too much, but indicate email in use
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        role: "ANALYST", // self-registered users are analysts by default
        isActive: true,
      },
      select: { id: true, name: true, email: true, role: true },
    });

    await logAudit("User", user.id, "CREATE", null, { id: user.id, email: user.email }, user.id);

    return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
  } catch (err: any) {
    console.error("Register failed", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
