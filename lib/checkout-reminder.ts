import "server-only";
import { and, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";

import db from "@/db/drizzle";
import { checkoutIntent, coursePurchase, funnelLead } from "@/db/schema";
import { COMMENCER_EN } from "@/lib/commencer-en";
import { getCommencerContent } from "@/lib/commencer-content";
import { ensureDbLockdown } from "@/lib/db-security";
import { getResend } from "@/lib/email/resend";
import { buildEmail, buttonHtml, escapeHtml, fineHtml, pHtml } from "@/lib/email/templates/_shell";
import { formatPaywallPrice, isPaywallCurrency, type PaywallCurrency } from "@/lib/geo-currency";
import { signEmail, unsubscribeUrl } from "@/lib/leads/unsub";
import { getPriceTest, priceFor, type PriceVariant } from "@/lib/price-test";

/**
 * The reminder of an unfinished payment. A visitor of the onboarding who taps "unlock", sees
 * the payment form and leaves is the warmest prospect the site has; when their e-mail is
 * known (it is asked just before the paywall), they get ONE message the next morning with a
 * link that brings them back to the paywall, at the price they saw. Nothing is sent to
 * someone who paid in the meantime or who unsubscribed, and never twice within two weeks.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOUR = 3_600_000;
/** A payment opened less than this long ago may still be under way. */
const WAIT_MS = 3 * HOUR;
/** Older than this, the moment has passed: no reminder. */
const MAX_AGE_MS = 5 * 24 * HOUR;
/** Someone who abandons again gets a new reminder only after this long. */
const QUIET_MS = 14 * 24 * HOUR;
const BATCH = 200;

const base = () => process.env.NEXT_PUBLIC_APP_URL || "https://www.quranlab.app";

let ensured = false;
async function ensureTable() {
  if (ensured) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "checkout_intent" (
      "email" text PRIMARY KEY,
      "locale" text NOT NULL DEFAULT 'fr',
      "currency" text NOT NULL DEFAULT 'EUR',
      "price_variant" text,
      "started_at" timestamptz NOT NULL DEFAULT now(),
      "reminder_sent_at" timestamptz,
      "reminder_outcome" text,
      "resumed_at" timestamptz
    );
  `);
  void ensureDbLockdown();
  ensured = true;
}

/** Records that this address opened the payment now. Best effort: never throws. */
export async function noteCheckoutStarted(input: { email: string; locale: string; currency: string; variant: PriceVariant | null }): Promise<void> {
  const email = (input.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 200) return;
  const locale = input.locale === "en" ? "en" : "fr";
  const currency = isPaywallCurrency(input.currency) ? input.currency : "EUR";
  try {
    await ensureTable();
    const now = new Date();
    await db
      .insert(checkoutIntent)
      .values({ email, locale, currency, priceVariant: input.variant, startedAt: now })
      .onConflictDoUpdate({
        target: checkoutIntent.email,
        set: {
          locale, currency, priceVariant: input.variant, startedAt: now,
          // A reminder already sent recently stays on record, so this new attempt does not trigger another.
          reminderSentAt: sql`CASE WHEN ${checkoutIntent.reminderSentAt} > ${new Date(now.getTime() - QUIET_MS).toISOString()}::timestamptz THEN ${checkoutIntent.reminderSentAt} ELSE NULL END`,
        },
      });
  } catch (e) {
    console.error("[checkout-reminder] not recorded:", (e as Error)?.message || e);
  }
}

/** The link of the e-mail: back to the paywall, signed so that only our message can carry it. */
export function resumeUrl(email: string): string {
  const e = email.trim().toLowerCase();
  return `${base()}/api/leads/resume?e=${encodeURIComponent(e)}&t=${signEmail(e)}`;
}

type Copy = { subject: string; heading: string; lead: string; offer: string; cta: string; fine: string; optOut: string };
function copyFor(locale: "fr" | "en", price: string): Copy {
  if (locale === "en") {
    return {
      subject: "Your Quranlab access is waiting",
      heading: "You were one step away",
      lead: "You opened the payment to unlock Quranlab, then stopped. If it was a matter of time, or of not having your card at hand, nothing is lost.",
      offer: `Your lifetime access is still there: ${price}, paid once, no subscription.`,
      cta: "Unlock my access",
      fine: "You receive this email because you started a payment on quranlab.app.",
      optOut: "Stop these emails",
    };
  }
  return {
    subject: "Ton accès à Quranlab t'attend",
    heading: "Tu y étais presque",
    lead: "Tu as ouvert le paiement pour débloquer Quranlab, puis tu t'es arrêté. Si c'était une question de temps, ou de carte pas sous la main, rien n'est perdu.",
    offer: `Ton accès à vie est toujours là : ${price}, en une seule fois, sans abonnement.`,
    cta: "Débloquer mon accès",
    fine: "Tu reçois cet e-mail parce que tu as commencé un paiement sur quranlab.app.",
    optOut: "Ne plus recevoir ces e-mails",
  };
}

/**
 * The message, ready to send. Exported so its content can be checked without sending anything.
 * `guarantee` is the paywall's own guarantee sentence: the e-mail never promises anything the
 * page does not.
 */
export function renderReminder(email: string, locale: "fr" | "en", price: string, guarantee?: string): { subject: string; html: string } {
  const c = copyFor(locale, price);
  const body = [
    pHtml(escapeHtml(c.lead)),
    pHtml(escapeHtml(c.offer), { bold: true }),
    buttonHtml({ href: resumeUrl(email), label: c.cta, variant: "dark" }),
    ...(guarantee ? [pHtml(escapeHtml(guarantee))] : []),
    fineHtml(`${escapeHtml(c.fine)}<br/><a href="${escapeHtml(unsubscribeUrl(email))}" style="color:#999999">${escapeHtml(c.optOut)}</a>`),
  ].join("\n");
  return { subject: c.subject, html: buildEmail({ preview: c.offer, heading: c.heading, bodyHtml: body, locale }) };
}

export type ReminderRun = { due: number; sent: number; skippedPaid: number; skippedOptedOut: number; failed: number };
type Sender = (to: string, subject: string, html: string) => Promise<boolean>;

const resendSender: Sender = async (to, subject, html) => {
  if (!process.env.RESEND_API_KEY) return false;
  const res = await getResend().emails.send({
    from: process.env.RESEND_FROM_EMAIL || "Quranlab <contact@quranlab.app>",
    to,
    replyTo: process.env.RESEND_REPLY_TO || "qalbanah@gmail.com",
    subject,
    html,
    headers: { "List-Unsubscribe": `<${unsubscribeUrl(to)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
  if (res.error) console.error("[checkout-reminder] refused:", res.error.message);
  return !res.error;
};

/** Sends the reminders that are due. Called once a day by the cron. `send` is replaceable for tests. */
export async function runCheckoutReminders(send: Sender = resendSender, now = new Date()): Promise<ReminderRun> {
  const out: ReminderRun = { due: 0, sent: 0, skippedPaid: 0, skippedOptedOut: 0, failed: 0 };
  await ensureTable();
  const due = await db
    .select()
    .from(checkoutIntent)
    .where(and(isNull(checkoutIntent.reminderSentAt), lte(checkoutIntent.startedAt, new Date(now.getTime() - WAIT_MS)), gte(checkoutIntent.startedAt, new Date(now.getTime() - MAX_AGE_MS))))
    .limit(BATCH);
  out.due = due.length;
  if (!due.length) return out;

  const emails = due.map((d) => d.email);
  const [paid, optedOut, test, fr] = await Promise.all([
    db.select({ email: sql<string>`lower(${coursePurchase.email})` }).from(coursePurchase).where(inArray(sql`lower(${coursePurchase.email})`, emails)),
    db.select({ email: funnelLead.email }).from(funnelLead).where(and(inArray(funnelLead.email, emails), eq(funnelLead.unsubscribed, true))).catch(() => [] as { email: string }[]),
    getPriceTest(),
    getCommencerContent(),
  ]);
  const paidSet = new Set(paid.map((p) => p.email));
  const outSet = new Set(optedOut.map((p) => p.email.toLowerCase()));

  for (const intent of due) {
    // Every address looked at is marked, whatever the outcome: it is never looked at twice.
    const mark = (outcome: "sent" | "paid" | "opted_out" | "failed") => db.update(checkoutIntent).set({ reminderSentAt: now, reminderOutcome: outcome }).where(eq(checkoutIntent.email, intent.email));
    if (paidSet.has(intent.email)) { await mark("paid"); out.skippedPaid++; continue; }
    if (outSet.has(intent.email)) { await mark("opted_out"); out.skippedOptedOut++; continue; }
    const locale = intent.locale === "en" ? "en" : "fr";
    const currency: PaywallCurrency = isPaywallCurrency(intent.currency) ? intent.currency : "EUR";
    // The price the paywall will show them when they come back: their side, if the test still runs.
    const paywall = (locale === "en" ? COMMENCER_EN : fr).paywall;
    const usual = paywall.amountCents;
    const guarantee = paywall.guaranteeTitle && paywall.guaranteeText ? `${paywall.guaranteeTitle.replace(/[.:\s]+$/, "")}. ${paywall.guaranteeText}` : undefined;
    const price = formatPaywallPrice(priceFor(usual, test, intent.priceVariant === "B" ? "B" : "A"), currency, locale).replace(/\s/g, "\u00a0");
    const { subject, html } = renderReminder(intent.email, locale, price, guarantee);
    // Marked before sending: a crash in the middle can lose one message, never send two.
    await mark("failed");
    let ok = false;
    try { ok = await send(intent.email, subject, html); } catch (e) { console.error("[checkout-reminder] send failed:", (e as Error)?.message || e); }
    if (ok) { await mark("sent"); out.sent++; } else out.failed++;
  }
  return out;
}

/** What the reminder link needs to bring someone back: their side of the test and their language. Marks the return. */
export async function takeIntentForResume(email: string): Promise<{ locale: "fr" | "en"; variant: PriceVariant | null } | null> {
  try {
    await ensureTable();
    const e = email.trim().toLowerCase();
    const row = await db.query.checkoutIntent.findFirst({ where: eq(checkoutIntent.email, e) });
    if (!row) return null;
    await db.update(checkoutIntent).set({ resumedAt: new Date() }).where(eq(checkoutIntent.email, e));
    return { locale: row.locale === "en" ? "en" : "fr", variant: row.priceVariant === "A" || row.priceVariant === "B" ? row.priceVariant : null };
  } catch (e) {
    console.error("[checkout-reminder] resume lookup failed:", (e as Error)?.message || e);
    return null;
  }
}

/** For the admin: reminders sent over 30 days, how many came back through the link, how many then bought. */
export async function reminderStats(): Promise<{ sent: number; resumed: number; bought: number } | null> {
  try {
    await ensureTable();
    const res = await db.execute(sql`
      SELECT COUNT(*)::int AS sent,
             COUNT(*) FILTER (WHERE i.resumed_at IS NOT NULL AND i.resumed_at >= i.reminder_sent_at)::int AS resumed,
             COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM course_purchase p WHERE lower(p.email) = i.email AND p.created_at >= i.reminder_sent_at))::int AS bought
      FROM checkout_intent i
      WHERE i.reminder_outcome = 'sent' AND i.reminder_sent_at > now() - interval '30 days'
    `);
    const r = ((res as unknown as { rows?: Record<string, unknown>[] }).rows ?? [])[0];
    return { sent: Number(r?.sent ?? 0), resumed: Number(r?.resumed ?? 0), bought: Number(r?.bought ?? 0) };
  } catch (e) {
    console.error("[checkout-reminder] stats failed:", (e as Error)?.message || e);
    return null;
  }
}
