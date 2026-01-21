// src/app/api/cron/alerts/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import sendgrid from "@sendgrid/mail";
import fetch from "node-fetch"; // node-fetch is available in Node 18+; on Vercel Next runtime we can use global fetch
// If your runtime environment uses a different fetch, remove the import above.

const CRON_HEADER = "x-cron-secret";

function nowDateOnlyUTC() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

// Helper: return true if a given Date is same calendar day (UTC) as today
function isSameUTCDate(a: Date, b: Date) {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

// configure sendgrid if provided
if (process.env.SENDGRID_API_KEY) {
  sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
}

/**
 * GET or POST /api/cron/alerts
 * Protected by header x-cron-secret
 */
export async function POST(req: NextRequest) {
  return await runAlerts(req);
}
export async function GET(req: NextRequest) {
  return await runAlerts(req);
}

async function runAlerts(req: NextRequest) {
  try {
    const provided = req.headers.get(CRON_HEADER) || "";
    if (!process.env.CRON_SECRET) {
      console.error("CRON_SECRET not configured");
      return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 500 });
    }
    if (provided !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const windowEnd = new Date(now);
    windowEnd.setUTCDate(windowEnd.getUTCDate() + 7);

    // Query tenders where submissionDeadline between now and now+7 days,
    // and goNoGoStatus != SUBMITTED
    const tenders = await prisma.tender.findMany({
      where: {
        submissionDeadline: {
          gte: now,
          lte: windowEnd,
        },
        goNoGoStatus: { not: "SUBMITTED" },
      },
      include: {
        // We'll need at least director code
        // searchBy and documents if needed
        searchBy: { select: { id: true, name: true } },
      },
    });

    if (!tenders || tenders.length === 0) {
      return NextResponse.json({ message: "No tenders to alert" });
    }

    const results: Array<any> = [];

    for (const tender of tenders) {
      try {
        // find director(s) matching allottedDirectorCode (role DIRECTOR)
        const directors = await prisma.user.findMany({
          where: {
            role: "DIRECTOR",
            directorCode: tender.allottedDirectorCode,
            isActive: true,
          },
        });

        if (!directors || directors.length === 0) {
          results.push({ tenderId: tender.id, status: "no-director" });
          continue;
        }

        // compute days to deadline (ceil)
        const diffMs = tender.submissionDeadline.getTime() - now.getTime();
        const daysToDeadline = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        // send to each director
        for (const director of directors) {
          // check if an alert has already been sent today for this (tender,director)
          const today = nowDateOnlyUTC();
          const yesterday = new Date(today);
          // query any alert logs where alertedAt is same UTC date
          const existing = await prisma.alertLog.findFirst({
            where: {
              tenderId: tender.id,
              directorId: director.id,
              alertedAt: {
                gte: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())),
                lt: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1)),
              },
            },
          });

          if (existing) {
            results.push({ tenderId: tender.id, directorId: director.id, status: "already-sent-today" });
            continue;
          }

          // Build message content
          const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
          const tenderUrl = baseUrl ? `${baseUrl}/dashboard/tenders/${tender.id}` : `/dashboard/tenders/${tender.id}`;

          const subject = `[Tender Alert] ${tender.companyName} — ${tender.tenderSubject} (deadline in ${daysToDeadline} day(s))`;
          const text = `Dear ${director.name},

This is an automated reminder that the tender "${tender.tenderSubject}" for ${tender.companyName} has a submission deadline on ${tender.submissionDeadline.toISOString().substring(0,10)} (in ${daysToDeadline} day(s)).

Current status: ${tender.goNoGoStatus}

Open in app: ${tenderUrl}

Regards,
Tender Management System
`;
          const html = `<p>Dear ${director.name},</p>
<p>This is an automated reminder that the tender "<strong>${tender.tenderSubject}</strong>" for <strong>${tender.companyName}</strong> has a submission deadline on <strong>${tender.submissionDeadline.toISOString().substring(0,10)}</strong> (in ${daysToDeadline} day(s)).</p>
<p><strong>Current status:</strong> ${tender.goNoGoStatus}</p>
<p><a href="${tenderUrl}" target="_blank" rel="noreferrer">Open tender in app</a></p>
<p>Regards,<br/>Tender Management System</p>`;

          // Send EMAIL if configured
          if (process.env.SENDGRID_API_KEY && process.env.ALERT_FROM_EMAIL) {
            try {
              await sendEmail(director.email, subject, text, html);
              await prisma.alertLog.create({
                data: {
                  tenderId: tender.id,
                  directorId: director.id,
                  method: "EMAIL",
                  daysToDeadline,
                },
              });
              results.push({ tenderId: tender.id, directorId: director.id, method: "EMAIL", status: "sent" });
            } catch (err: any) {
              console.error("Send email failed", err?.message || err);
              results.push({ tenderId: tender.id, directorId: director.id, method: "EMAIL", status: "failed", error: String(err?.message || err) });
              // still create AlertLog with failed status? we will not create one to allow retries next day
            }
          } else if (process.env.SLACK_WEBHOOK_URL) {
            try {
              await sendSlack(process.env.SLACK_WEBHOOK_URL, {
                text: subject,
                blocks: [
                  { type: "section", text: { type: "mrkdwn", text: `*${subject}*` } },
                  { type: "section", text: { type: "mrkdwn", text: `<${tenderUrl}|Open tender in app>` } },
                ],
              });
              await prisma.alertLog.create({
                data: {
                  tenderId: tender.id,
                  directorId: director.id,
                  method: "SLACK",
                  daysToDeadline,
                },
              });
              results.push({ tenderId: tender.id, directorId: director.id, method: "SLACK", status: "sent" });
            } catch (err: any) {
              console.error("Slack send failed", err?.message || err);
              results.push({ tenderId: tender.id, directorId: director.id, method: "SLACK", status: "failed", error: String(err?.message || err) });
            }
          } else {
            // No notifier configured — log and create alert log to avoid spamming
            console.warn("No notifier configured (SENDGRID_API_KEY or SLACK_WEBHOOK_URL). Skipping send but logging alert.");
            await prisma.alertLog.create({
              data: {
                tenderId: tender.id,
                directorId: director.id,
                method: "EMAIL", // default
                daysToDeadline,
              },
            });
            results.push({ tenderId: tender.id, directorId: director.id, method: "NONE", status: "logged" });
          }
        } // end for each director
      } catch (innerErr) {
        console.error("Tender processing failed", tender.id, innerErr);
        results.push({ tenderId: tender.id, status: "tender-processing-failed", error: String((innerErr as any).message || innerErr) });
      }
    } // end for tenders

    return NextResponse.json({ ok: true, now: new Date().toISOString(), processed: results });
  } catch (err) {
    console.error("Alert job failed", err);
    return NextResponse.json({ error: "Alert job failed", detail: String((err as any).message || err) }, { status: 500 });
  }
}

/** Send email using SendGrid */
async function sendEmail(to: string, subject: string, text: string, html: string) {
  if (!process.env.SENDGRID_API_KEY || !process.env.ALERT_FROM_EMAIL) {
    throw new Error("SendGrid not configured");
  }

  const msg: any = {
    to,
    from: {
      email: process.env.ALERT_FROM_EMAIL!,
      name: process.env.ALERT_FROM_NAME || "Tender Alerts",
    },
    subject,
    text,
    html,
  };

  // @ts-ignore
  await sendgrid.send(msg);
}

/** Send message to Slack webhook */
async function sendSlack(webhookUrl: string, payload: any) {
  // Use global fetch (Next runtime, Node 18+)
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Slack webhook failed: ${res.status} ${text}`);
  }
}
