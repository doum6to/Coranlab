import "server-only";
import { sql } from "drizzle-orm";

import db from "@/db/drizzle";
import { storyDonation } from "@/db/schema";
import { ensureDbLockdown } from "@/lib/db-security";

/**
 * Support payments of the pixel stories site. The public figures (amount raised, number of
 * supporters, list of names) come from these rows and from nothing else: a row exists only
 * for a payment Stripe confirmed.
 */
let ensured = false;
async function ensureTable() {
  if (ensured) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "story_donation" (
      "id" serial PRIMARY KEY,
      "stripe_session_id" text NOT NULL UNIQUE,
      "amount_cents" integer NOT NULL,
      "currency" text NOT NULL DEFAULT 'EUR',
      "display_name" text,
      "hidden" boolean NOT NULL DEFAULT false,
      "created_at" timestamptz NOT NULL DEFAULT now()
    );
  `);
  // Added with the monthly support. The table may already exist without them.
  await db.execute(sql`ALTER TABLE "story_donation" ADD COLUMN IF NOT EXISTS "subscription_id" text`);
  await db.execute(sql`ALTER TABLE "story_donation" ADD COLUMN IF NOT EXISTS "mail_sent" boolean NOT NULL DEFAULT false`);
  void ensureDbLockdown();
  ensured = true;
}

/** A name fit for a public list: letters, digits, spaces and a few signs, 24 characters at most. A dot inside a word is dropped, so the list cannot carry a web address. */
export function cleanDisplayName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFC").replace(/[^\p{L}\p{N} .'’-]/gu, "").replace(/\.(?=\S)/g, "").replace(/\s+/g, " ").trim().slice(0, 24).trim();
  return name.length >= 2 ? name : null;
}

/**
 * Records a confirmed payment once: Stripe may deliver the same event several times.
 * `sessionId` is the Checkout session for a first payment, the invoice for each later month
 * of a monthly support.
 */
export async function recordDonation(input: { sessionId: string; amountCents: number; currency: string; displayName: string | null; subscriptionId?: string | null }): Promise<void> {
  if (!input.sessionId || !Number.isFinite(input.amountCents) || input.amountCents <= 0) return;
  await ensureTable();
  await db
    .insert(storyDonation)
    .values({ stripeSessionId: input.sessionId, amountCents: Math.round(input.amountCents), currency: (input.currency || "EUR").toUpperCase(), displayName: cleanDisplayName(input.displayName), subscriptionId: input.subscriptionId || null })
    .onConflictDoNothing({ target: storyDonation.stripeSessionId });
}

/** True once per recorded payment: the caller that gets `true` sends the confirmation e-mail. */
export async function claimConfirmationMail(sessionId: string): Promise<boolean> {
  await ensureTable();
  const res = await db.execute(sql`UPDATE story_donation SET mail_sent = true WHERE stripe_session_id = ${sessionId} AND mail_sent = false RETURNING id`);
  return ((res as { rows?: unknown[] }).rows ?? []).length > 0;
}

/** Gives the e-mail another chance when sending failed. */
export async function releaseConfirmationMail(sessionId: string): Promise<void> {
  await db.execute(sql`UPDATE story_donation SET mail_sent = false WHERE stripe_session_id = ${sessionId}`);
}

export type Supporter = { name: string | null; amountCents: number; at: string; monthly: boolean };
export type SupportState = { raisedCents: number; supporters: number; recent: Supporter[]; top: Supporter[] };

const EMPTY: SupportState = { raisedCents: 0, supporters: 0, recent: [], top: [] };

/** What the support page shows. A database failure shows an empty page, never an error. */
export async function getSupportState(): Promise<SupportState> {
  try {
    await ensureTable();
    const rows = (r: unknown) => (r as { rows?: Record<string, unknown>[] }).rows ?? [];
    const [totals, recent, top] = await Promise.all([
      db.execute(sql`SELECT COALESCE(SUM(amount_cents), 0)::int AS raised, COUNT(DISTINCT COALESCE(subscription_id, stripe_session_id))::int AS n FROM story_donation`),
      db.execute(sql`SELECT CASE WHEN hidden THEN NULL ELSE display_name END AS name, amount_cents, created_at, subscription_id IS NOT NULL AS monthly FROM story_donation ORDER BY created_at DESC LIMIT 10`),
      db.execute(sql`SELECT CASE WHEN hidden THEN NULL ELSE display_name END AS name, amount_cents, created_at, subscription_id IS NOT NULL AS monthly FROM story_donation ORDER BY amount_cents DESC, created_at DESC LIMIT 10`),
    ]);
    const list = (r: unknown): Supporter[] => rows(r).map((x) => ({ name: (x.name as string | null) ?? null, amountCents: Number(x.amount_cents), at: new Date(x.created_at as string).toISOString(), monthly: x.monthly === true }));
    const t = rows(totals)[0];
    return { raisedCents: Number(t?.raised ?? 0), supporters: Number(t?.n ?? 0), recent: list(recent), top: list(top) };
  } catch (e) {
    console.error("[stories] support state unavailable:", (e as Error)?.message || e);
    return EMPTY;
  }
}
