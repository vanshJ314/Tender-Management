// src/lib/mailer.ts
import sendgrid from "@sendgrid/mail";

if (process.env.SENDGRID_API_KEY) {
  sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
}

export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  if (!process.env.SENDGRID_API_KEY || !process.env.ALERT_FROM_EMAIL) {
    throw new Error("SendGrid not configured (SENDGRID_API_KEY or ALERT_FROM_EMAIL missing)");
  }

  const msg: any = {
    to,
    from: {
      email: process.env.ALERT_FROM_EMAIL!,
      name: process.env.ALERT_FROM_NAME || "Tender Alerts",
    },
    subject,
    text,
  };

  if (html) msg.html = html;

  // Forward SendGrid response (throws on error)
  await sendgrid.send(msg);
}
