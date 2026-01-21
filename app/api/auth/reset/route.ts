// src/app/api/auth/reset/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetSchema } from "@/lib/validators/auth";
import { logAudit } from "@/lib/audit";

/**
 * POST /api/auth/reset
 * Body: { email, token, newPassword }
 *
 * Verifies token, sets new password, marks token used.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { email, token, newPassword } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Invalid token or email" }, { status: 400 });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // find matching token
    const prt = await prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        tokenHash,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!prt) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
    }

    // Update password
    const hashed = await bcrypt.hash(newPassword, 12);
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { password: hashed },
    });

    // Mark token used
    await prisma.passwordResetToken.update({
      where: { id: prt.id },
      data: { used: true },
    });

    // Audit log
    await logAudit("User", user.id, "PASSWORD_RESET", null, { id: user.id }, user.id);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Reset password failed", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
