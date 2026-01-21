// src/app/api/auth/forgot/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { forgotSchema } from "@/lib/validators/auth";
import { sendEmail } from "@/lib/mailer";

/**
 * POST /api/auth/forgot
 * Body: { email }
 *
 * Sends a password reset email if the account exists.
 * Response is always 200 to avoid account enumeration.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: true }); // don't reveal validation errors
    }

    const { email } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    // Always return 200; if user doesn't exist, we don't disclose
    if (!user) {
      return NextResponse.json({ ok: true });
    }

    // Generate one-time token (raw)
    const raw = crypto.randomBytes(32).toString("hex"); // 64 chars
    const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");

    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

    // Save token record
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    // Build reset URL
    const base = process.env.NEXT_PUBLIC_BASE_URL || "";
    const resetUrl = base
      ? `${base}/auth/reset?token=${raw}&email=${encodeURIComponent(email)}`
      : `/auth/reset?token=${raw}&email=${encodeURIComponent(email)}`;

    // Send email
    try {
      const subject = `Password reset for Tender Management`;
      const text = `You requested a password reset. Click or paste the link below to reset your password (valid for 1 hour):

${resetUrl}

If you did not request this, ignore this email.
`;
      const html = `<p>You requested a password reset. Click the link below to reset your password (valid for 1 hour):</p>
<p><a href="${resetUrl}">${resetUrl}</a></p>
<p>If you did not request this, ignore this email.</p>`;

      await sendEmail(user.email, subject, text, html);
    } catch (mailErr) {
      console.error("Failed to send reset email", mailErr);
      // We still return ok; token exists in DB and can be used if needed.
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Forgot password error", err);
    return NextResponse.json({ ok: true });
  }
}
