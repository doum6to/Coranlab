"use server";

import { and, gte, inArray, sql } from "drizzle-orm";

import db from "@/db/drizzle";
import { analyticsEvent } from "@/db/schema";
import { isAdminAuthed } from "@/lib/admin-auth";
import { COMMENCER_PATH_LIST } from "@/lib/commencer-paths";
import { getCommencerContent } from "@/lib/commencer-content";
import { PRICE_TEST_MAX, PRICE_TEST_MIN, getPriceTest, savePriceTest, type PriceTest } from "@/lib/price-test";

export type PriceSide = { views: number; clicks: number; purchases: number; revenue: number };
export type PriceTestState = { test: PriceTest; /** The usual price (variant A), in minor units. */ baseCents: number; results: { A: PriceSide; B: PriceSide } | null };

const emptySide = (): PriceSide => ({ views: 0, clicks: 0, purchases: 0, revenue: 0 });

/** What each side of the test has done since it was switched on. */
async function readResults(since: string): Promise<{ A: PriceSide; B: PriceSide }> {
  const out = { A: emptySide(), B: emptySide() };
  const from = new Date(since);
  const seen = await db.execute(sql`
    SELECT event, meta, COUNT(DISTINCT session_id)::int AS n
    FROM analytics_event
    WHERE event IN ('cm_price_view', 'cm_price_click') AND meta IN ('A', 'B') AND created_at >= ${from.toISOString()}::timestamptz
    GROUP BY event, meta
  `);
  for (const r of ((seen as unknown as { rows?: { event: string; meta: "A" | "B"; n: number }[] }).rows ?? [])) {
    if (r.event === "cm_price_view") out[r.meta].views = Number(r.n);
    else out[r.meta].clicks = Number(r.n);
  }
  const sales = await db
    .select({ meta: analyticsEvent.meta })
    .from(analyticsEvent)
    .where(and(inArray(analyticsEvent.path, COMMENCER_PATH_LIST), sql`${analyticsEvent.event} = 'purchase'`, gte(analyticsEvent.createdAt, from)));
  for (const s of sales) {
    try {
      const m = JSON.parse(s.meta || "{}") as { price_variant?: string; amount?: number };
      if (m.price_variant !== "A" && m.price_variant !== "B") continue; // paid before the test, or outside it
      out[m.price_variant].purchases += 1;
      out[m.price_variant].revenue += Number(m.amount) || 0;
    } catch { /* an unreadable row is not a sale of the test */ }
  }
  return out;
}

export async function getPriceTestState(): Promise<PriceTestState | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  try {
    const [test, content] = await Promise.all([getPriceTest(), getCommencerContent()]);
    return { test, baseCents: content.paywall.amountCents, results: test.startedAt ? await readResults(test.startedAt) : null };
  } catch (e) {
    console.error("[price-test] state failed:", e);
    return { error: "Lecture impossible." };
  }
}

/** Switches the test on or off, or changes the price of variant B. Switching on (or changing the price) restarts the count. */
export async function updatePriceTest(input: { enabled: boolean; amountCents: number }): Promise<PriceTestState | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  const amount = Math.round(Number(input?.amountCents));
  if (!Number.isFinite(amount) || amount < PRICE_TEST_MIN || amount > PRICE_TEST_MAX) return { error: `Le prix testé doit être compris entre ${PRICE_TEST_MIN / 100} et ${PRICE_TEST_MAX / 100}.` };
  try {
    const current = await getPriceTest();
    // Counted from the moment it is switched on, or from a change of the tested price (the old figures would mix two prices).
    const restart = !!input.enabled && (!current.enabled || current.amountCents !== amount || !current.startedAt);
    await savePriceTest({ enabled: !!input.enabled, amountCents: amount, startedAt: restart ? new Date().toISOString() : current.startedAt });
    return await getPriceTestState();
  } catch (e) {
    console.error("[price-test] update failed:", e);
    return { error: "L'enregistrement a échoué." };
  }
}
