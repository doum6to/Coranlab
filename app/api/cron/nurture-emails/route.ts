import { NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";

import db from "@/db/drizzle";
import { funnelLead, coursePurchase } from "@/db/schema";
import { isCronCall } from "@/lib/cron-auth";
import { getLeadMagnetContent } from "@/lib/lead-magnet-content";
import { sendNurtureEmail } from "@/lib/email/send-lead-emails";
import { ensureLeadTable } from "@/actions/lead-magnet";
import { runCheckoutReminders } from "@/lib/checkout-reminder";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DAY_MS = 86_400_000;
const BATCH = 200;
/**
 * A message this late is not sent any more: the sequence says "yesterday you received…". It also
 * keeps the first run after a long stop from writing to everyone who ever left an address.
 */
const MAX_LATE_DAYS = 7;
/** The mail service accepts only a few messages per second, and a run has 60 seconds. */
const GAP_MS = 550;
const BUDGET_MS = 50_000;

/**
 * Daily drip: sends the next nurture email to leads whose `nurtureNextAt` is due
 * and who haven't purchased. Leads who bought (course_purchase by email) are
 * stopped. Idempotent per lead because each send advances `nurtureStep` and
 * reschedules (or clears) `nurtureNextAt`.
 */
export async function GET(req: Request) {
  if (!isCronCall(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureLeadTable();
  } catch (e) {
    console.error("[cron/nurture] ensure table failed:", e);
  }

  const startedAt = Date.now();
  // Unfinished payments of the onboarding: one reminder each, independent of the drip below.
  const checkout = await runCheckoutReminders("schedule");

  const content = await getLeadMagnetContent();
  const steps = content.nurture;
  const now = new Date();

  let sent = 0;
  let stopped = 0;
  let finished = 0;

  try {
    const due = await db
      .select()
      .from(funnelLead)
      .where(
        and(
          lte(funnelLead.nurtureNextAt, now),
          gte(funnelLead.nurtureNextAt, new Date(now.getTime() - MAX_LATE_DAYS * DAY_MS)),
          eq(funnelLead.unsubscribed, false),
        ),
      )
      .orderBy(asc(funnelLead.nurtureNextAt))
      .limit(BATCH);

    for (const lead of due) {
      if (Date.now() - startedAt > BUDGET_MS) break; // the others are first in line tomorrow
      const step = lead.nurtureStep ?? 0;

      // No more steps configured → stop this lead.
      if (step >= steps.length) {
        await db
          .update(funnelLead)
          .set({ nurtureNextAt: null, updatedAt: new Date() })
          .where(eq(funnelLead.id, lead.id));
        finished++;
        continue;
      }

      // Already a customer → stop nurturing.
      const purchased = await db.query.coursePurchase.findFirst({
        where: eq(coursePurchase.email, lead.email),
      });
      if (purchased) {
        await db
          .update(funnelLead)
          .set({ nurtureNextAt: null, updatedAt: new Date() })
          .where(eq(funnelLead.id, lead.id));
        stopped++;
        continue;
      }

      await new Promise((r) => setTimeout(r, GAP_MS));
      const current = steps[step];
      const res = await sendNurtureEmail(
        lead.email,
        { subject: current.subject, bodyHtml: current.bodyHtml },
        content,
      );

      const nextStep = step + 1;
      const nextAt =
        nextStep < steps.length
          ? new Date(Date.now() + (steps[nextStep].delayDays ?? 2) * DAY_MS)
          : null;

      // Advance even if the send failed, so one bad address can't wedge the loop.
      await db
        .update(funnelLead)
        .set({ nurtureStep: nextStep, nurtureNextAt: nextAt, updatedAt: new Date() })
        .where(eq(funnelLead.id, lead.id));

      if (res.ok) sent++;
    }
  } catch (e) {
    console.error("[cron/nurture] run failed:", e);
    return NextResponse.json({ error: "run failed", checkout }, { status: 500 });
  }

  return NextResponse.json({ ok: true, sent, stopped, finished, checkout });
}
