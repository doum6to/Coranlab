import "server-only";
import { and, desc, eq, gte, inArray, isNull, lte, or, sql } from "drizzle-orm";

import db from "@/db/drizzle";
import { appSetting, checkoutIntent, coursePurchase, funnelLead } from "@/db/schema";
import { asCommencerLocale, type CommencerLocale } from "@/lib/commencer-paths";
import { commencerContentFor } from "@/lib/commencer-content";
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
 * A message the mail service refused is tried again at the next runs, for five days, and every
 * run leaves a trace (when, how many, last refusal) that the admin shows.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOUR = 3_600_000;
/** A payment opened less than this long ago may still be under way. */
const WAIT_MS = 3 * HOUR;
/** Older than this, the moment has passed: no reminder. */
const MAX_AGE_MS = 5 * 24 * HOUR;
/** Payments the daily run never reached (it was not running yet): the admin can still write to them, up to this age. */
const MISSED_MAX_AGE_MS = 30 * 24 * HOUR;
/** Someone who abandons again gets a new reminder only after this long. */
const QUIET_MS = 14 * 24 * HOUR;
/** Per run, so that a run always ends within the time a request is given. */
const BATCH = 40;
/** The mail service accepts only a few messages per second. */
const GAP_MS = 550;
const LAST_RUN_KEY = "checkout_reminder_last_run";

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
  const locale = asCommencerLocale(input.locale);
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

/**
 * The visitor asked for the link themselves ("not now, send it to me"): it goes out with the next
 * daily run even if they were reminded recently. False when it will not be sent (address refused,
 * unsubscribed, database error), so the page never announces a message that does not come.
 */
export async function requestCheckoutLink(input: { email: string; locale: string; currency: string; variant: PriceVariant | null }): Promise<boolean> {
  const email = (input.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 200) return false;
  try {
    await noteCheckoutStarted(input);
    const optedOut = await db.select({ email: funnelLead.email }).from(funnelLead).where(and(eq(funnelLead.email, email), eq(funnelLead.unsubscribed, true))).catch(() => []);
    if (optedOut.length) return false;
    const kept = await db.update(checkoutIntent).set({ reminderSentAt: null }).where(eq(checkoutIntent.email, email)).returning({ email: checkoutIntent.email });
    return kept.length > 0;
  } catch (e) {
    console.error("[checkout-reminder] link request not recorded:", (e as Error)?.message || e);
    return false;
  }
}

/** The link of the e-mail: back to the paywall, signed so that only our message can carry it. */
export function resumeUrl(email: string): string {
  const e = email.trim().toLowerCase();
  return `${base()}/api/leads/resume?e=${encodeURIComponent(e)}&t=${signEmail(e)}`;
}

type Copy = { subject: string; heading: string; lead: string; offer: string; cta: string; fine: string; optOut: string };
function copyFor(locale: CommencerLocale, price: string): Copy {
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
  if (locale === "es") {
    return {
      subject: "Tu acceso a Quranlab te espera",
      heading: "Estabas a un paso",
      lead: "Abriste el pago para desbloquear Quranlab y lo dejaste a medias. Si fue por falta de tiempo, o porque no tenías la tarjeta a mano, no se ha perdido nada.",
      offer: `Tu acceso de por vida sigue ahí: ${price}, un solo pago, sin suscripción.`,
      cta: "Desbloquear mi acceso",
      fine: "Recibes este correo porque empezaste un pago en quranlab.app.",
      optOut: "No recibir más estos correos",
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
export function renderReminder(email: string, locale: CommencerLocale, price: string, guarantee?: string): { subject: string; html: string } {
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
type Sender = (to: string, subject: string, html: string) => Promise<{ ok: boolean; error?: string }>;
/** What the last run did. `by` tells the daily schedule from the button of the admin. */
export type LastRun = ReminderRun & { at: string; by: "schedule" | "admin"; error: string | null };

const resendSender: Sender = async (to, subject, html) => {
  if (!process.env.RESEND_API_KEY) return { ok: false, error: "RESEND_API_KEY absent" };
  const res = await getResend().emails.send({
    from: process.env.RESEND_FROM_EMAIL || "Quranlab <contact@quranlab.app>",
    to,
    replyTo: process.env.RESEND_REPLY_TO || "qalbanah@gmail.com",
    subject,
    html,
    headers: { "List-Unsubscribe": `<${unsubscribeUrl(to)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
  if (res.error) console.error("[checkout-reminder] refused:", res.error.message);
  return res.error ? { ok: false, error: `${res.error.name}: ${res.error.message}` } : { ok: true };
};

/** Never dealt with, or refused by the mail service; opened long enough ago, not too long ago. `missed`: the older ones instead. */
const isDue = (now: Date, missed: boolean) => and(
  or(isNull(checkoutIntent.reminderSentAt), eq(checkoutIntent.reminderOutcome, "failed")),
  lte(checkoutIntent.startedAt, new Date(now.getTime() - (missed ? MAX_AGE_MS : WAIT_MS))),
  gte(checkoutIntent.startedAt, new Date(now.getTime() - (missed ? MISSED_MAX_AGE_MS : MAX_AGE_MS))),
);

async function saveLastRun(run: LastRun): Promise<void> {
  try {
    const value = JSON.stringify(run);
    await db.insert(appSetting).values({ key: LAST_RUN_KEY, value }).onConflictDoUpdate({ target: appSetting.key, set: { value, updatedAt: new Date() } });
  } catch (e) {
    console.error("[checkout-reminder] run not recorded:", (e as Error)?.message || e);
  }
}

/** Sends the reminders that are due: once a day by the schedule, or from the admin. `send` is replaceable for tests; `missed` writes to the older payments nobody was reminded of. */
export async function runCheckoutReminders(by: LastRun["by"], send: Sender = resendSender, now = new Date(), missed = false): Promise<LastRun> {
  const out: ReminderRun = { due: 0, sent: 0, skippedPaid: 0, skippedOptedOut: 0, failed: 0 };
  let error: string | null = null;
  try {
    error = await sendDue(out, send, now, missed);
  } catch (e) {
    console.error("[checkout-reminder] run stopped:", (e as Error)?.message || e);
    error = ((e as Error)?.message || String(e)).slice(0, 200);
  }
  const run: LastRun = { ...out, at: new Date().toISOString(), by, error };
  await saveLastRun(run);
  return run;
}

/** Fills `out` as it goes. Returns the last refusal, if any. */
async function sendDue(out: ReminderRun, send: Sender, now: Date, missed: boolean): Promise<string | null> {
  let refusal: string | null = null;
  await ensureTable();
  const due = await db
    .select()
    .from(checkoutIntent)
    .where(isDue(now, missed))
    .orderBy(desc(checkoutIntent.startedAt))
    .limit(BATCH);
  out.due = due.length;
  if (!due.length) return null;

  const emails = due.map((d) => d.email);
  const [paid, optedOut, test] = await Promise.all([
    db.select({ email: sql<string>`lower(${coursePurchase.email})` }).from(coursePurchase).where(inArray(sql`lower(${coursePurchase.email})`, emails)),
    db.select({ email: funnelLead.email }).from(funnelLead).where(and(inArray(funnelLead.email, emails), eq(funnelLead.unsubscribed, true))).catch(() => [] as { email: string }[]),
    getPriceTest(),
  ]);
  const paidSet = new Set(paid.map((p) => p.email));
  const outSet = new Set(optedOut.map((p) => p.email.toLowerCase()));

  for (const intent of due) {
    const mark = (outcome: "sent" | "paid" | "opted_out" | "failed") => db.update(checkoutIntent).set({ reminderSentAt: now, reminderOutcome: outcome }).where(eq(checkoutIntent.email, intent.email));
    if (paidSet.has(intent.email)) { await mark("paid"); out.skippedPaid++; continue; }
    if (outSet.has(intent.email)) { await mark("opted_out"); out.skippedOptedOut++; continue; }
    const locale = asCommencerLocale(intent.locale);
    const currency: PaywallCurrency = isPaywallCurrency(intent.currency) ? intent.currency : "EUR";
    // The price the paywall will show them when they come back: their side, if the test still runs.
    const paywall = (await commencerContentFor(locale)).paywall;
    const usual = paywall.amountCents;
    const guarantee = paywall.guaranteeTitle && paywall.guaranteeText ? `${paywall.guaranteeTitle.replace(/[.:\s]+$/, "")}. ${paywall.guaranteeText}` : undefined;
    const price = formatPaywallPrice(priceFor(usual, test, intent.priceVariant === "B" ? "B" : "A"), currency, locale).replace(/\s/g, "\u00a0");
    const { subject, html } = renderReminder(intent.email, locale, price, guarantee);
    // Taken before sending, by one run only: a crash in the middle can lose one message, never
    // send two. Only a clear refusal is tried again at the next run.
    const taken = await db
      .update(checkoutIntent)
      .set({ reminderSentAt: now, reminderOutcome: "sending" })
      .where(and(eq(checkoutIntent.email, intent.email), isDue(now, missed)))
      .returning({ email: checkoutIntent.email });
    if (!taken.length) continue;
    if (out.sent + out.failed > 0) await new Promise((r) => setTimeout(r, GAP_MS));
    try {
      const res = await send(intent.email, subject, html);
      if (res.ok) { await mark("sent"); out.sent++; continue; }
      await mark("failed");
      refusal = (res.error || "refus sans explication").slice(0, 200);
    } catch (e) {
      console.error("[checkout-reminder] send failed:", (e as Error)?.message || e);
      refusal = ((e as Error)?.message || String(e)).slice(0, 200);
    }
    out.failed++;
  }
  return refusal;
}

/** What the reminder link needs to bring someone back: their side of the test and their language. Marks the return. */
export async function takeIntentForResume(email: string): Promise<{ locale: CommencerLocale; variant: PriceVariant | null } | null> {
  try {
    await ensureTable();
    const e = email.trim().toLowerCase();
    const row = await db.query.checkoutIntent.findFirst({ where: eq(checkoutIntent.email, e) });
    if (!row) return null;
    await db.update(checkoutIntent).set({ resumedAt: new Date() }).where(eq(checkoutIntent.email, e));
    return { locale: asCommencerLocale(row.locale), variant: row.priceVariant === "A" || row.priceVariant === "B" ? row.priceVariant : null };
  } catch (e) {
    console.error("[checkout-reminder] resume lookup failed:", (e as Error)?.message || e);
    return null;
  }
}

export type ReminderStats = {
  sent: number; resumed: number; bought: number;
  /** Payments opened by someone whose e-mail is known, and what became of the ones not written to. */
  known: number; waiting: number; refused: number; paid: number; optedOut: number;
  /** Too old for the daily run, never written to and not paid; and opened within the last three hours. */
  missed: number; justOpened: number;
  lastRun: LastRun | null;
};

/** For the admin, over 30 days: reminders sent and what they brought, and why the others were not sent. */
export async function reminderStats(): Promise<ReminderStats | null> {
  try {
    await ensureTable();
    const res = await db.execute(sql`
      SELECT COUNT(*) FILTER (WHERE i.reminder_outcome = 'sent')::int AS sent,
             COUNT(*) FILTER (WHERE i.reminder_outcome = 'sent' AND i.resumed_at >= i.reminder_sent_at)::int AS resumed,
             COUNT(*) FILTER (WHERE i.reminder_outcome = 'sent' AND EXISTS (SELECT 1 FROM course_purchase p WHERE lower(p.email) = i.email AND p.created_at >= i.reminder_sent_at))::int AS bought,
             COUNT(*)::int AS known,
             COUNT(*) FILTER (WHERE (i.reminder_sent_at IS NULL OR i.reminder_outcome = 'failed') AND i.started_at <= now() - interval '3 hours' AND i.started_at >= now() - interval '5 days')::int AS waiting,
             COUNT(*) FILTER (WHERE i.reminder_outcome = 'failed')::int AS refused,
             COUNT(*) FILTER (WHERE i.reminder_outcome = 'paid' OR (i.reminder_sent_at IS NULL AND i.started_at < now() - interval '5 days' AND EXISTS (SELECT 1 FROM course_purchase p WHERE lower(p.email) = i.email)))::int AS paid,
             COUNT(*) FILTER (WHERE i.reminder_sent_at IS NULL AND i.started_at < now() - interval '5 days' AND NOT EXISTS (SELECT 1 FROM course_purchase p WHERE lower(p.email) = i.email))::int AS missed,
             COUNT(*) FILTER (WHERE i.reminder_sent_at IS NULL AND i.started_at > now() - interval '3 hours')::int AS just_opened,
             COUNT(*) FILTER (WHERE i.reminder_outcome = 'opted_out')::int AS opted_out
      FROM checkout_intent i
      WHERE COALESCE(i.reminder_sent_at, i.started_at) > now() - interval '30 days'
    `);
    const last = await db.query.appSetting.findFirst({ where: eq(appSetting.key, LAST_RUN_KEY) });
    let lastRun: LastRun | null = null;
    try { lastRun = last?.value ? (JSON.parse(last.value) as LastRun) : null; } catch { /* unreadable: shown as never run */ }
    const r = ((res as unknown as { rows?: Record<string, unknown>[] }).rows ?? [])[0];
    const n = (k: string) => Number(r?.[k] ?? 0);
    return { sent: n("sent"), resumed: n("resumed"), bought: n("bought"), known: n("known"), waiting: n("waiting"), refused: n("refused"), paid: n("paid"), optedOut: n("opted_out"), missed: n("missed"), justOpened: n("just_opened"), lastRun };
  } catch (e) {
    console.error("[checkout-reminder] stats failed:", (e as Error)?.message || e);
    return null;
  }
}
