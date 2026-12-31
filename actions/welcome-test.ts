"use server";

import { sql } from "drizzle-orm";

import db from "@/db/drizzle";
import { isAdminAuthed } from "@/lib/admin-auth";
import { getWelcomeTest, saveWelcomeTest, type WelcomeTest } from "@/lib/welcome-test";

export type WelcomeSideStats = { visitors: number; taps: number; paywall: number; checkout: number; purchases: number; revenue: number };
export type WelcomeTestState = { test: WelcomeTest; results: { A: WelcomeSideStats; B: WelcomeSideStats } };

const empty = (): WelcomeSideStats => ({ visitors: 0, taps: 0, paywall: 0, checkout: 0, purchases: 0, revenue: 0 });

async function readResults(since: string) {
  const out = { A: empty(), B: empty() };
  const res = (await db.execute(sql`
    WITH ev AS (
      SELECT session_id, event, meta FROM analytics_event
      WHERE event IN ('cm_step', 'cm_first_tap', 'cm_checkout_start') AND created_at >= ${since}::timestamptz
    ), side AS (
      SELECT session_id, MIN(split_part(meta, '|', 3)) AS side,
        BOOL_OR(split_part(meta, '|', 2) = 'paywall') AS paywall
      FROM ev WHERE event = 'cm_step' AND split_part(meta, '|', 3) IN ('A', 'B') GROUP BY session_id
    )
    SELECT s.side, COUNT(*)::int AS visitors, COUNT(*) FILTER (WHERE s.paywall)::int AS paywall,
      COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM ev WHERE ev.session_id = s.session_id AND ev.event = 'cm_first_tap'))::int AS taps,
      COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM ev WHERE ev.session_id = s.session_id AND ev.event = 'cm_checkout_start'))::int AS checkout
    FROM side s GROUP BY s.side
  `)) as unknown as { rows?: ({ side: "A" | "B" } & Record<string, number>)[] };
  for (const r of res.rows ?? []) Object.assign(out[r.side], { visitors: Number(r.visitors), taps: Number(r.taps), paywall: Number(r.paywall), checkout: Number(r.checkout) });

  const sales = (await db.execute(sql`
    SELECT meta FROM analytics_event WHERE event = 'purchase' AND path IN ('/commencer', '/start', '/empezar') AND created_at >= ${since}::timestamptz
  `)) as unknown as { rows?: { meta: string | null }[] };
  for (const s of sales.rows ?? []) {
    try {
      const m = JSON.parse(s.meta || "{}") as { welcome?: string; amount?: number };
      if (m.welcome !== "A" && m.welcome !== "B") continue;
      out[m.welcome].purchases += 1;
      out[m.welcome].revenue += Number(m.amount) || 0;
    } catch { /* an unreadable row is not a sale of the test */ }
  }
  return out;
}

export async function getWelcomeTestState(): Promise<WelcomeTestState | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  try {
    const test = await getWelcomeTest();
    return { test, results: await readResults(test.startedAt) };
  } catch (e) {
    console.error("[welcome-test] state failed:", e);
    return { error: "Lecture impossible." };
  }
}

/** Half and half, or one welcome for everyone. Going back to half and half restarts the count. */
export async function setWelcomeMode(mode: WelcomeTest["mode"]): Promise<WelcomeTestState | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  if (mode !== "test" && mode !== "A" && mode !== "B") return { error: "Choix inconnu." };
  try {
    const current = await getWelcomeTest();
    await saveWelcomeTest({ mode, startedAt: mode === "test" && current.mode !== "test" ? new Date().toISOString() : current.startedAt });
    return await getWelcomeTestState();
  } catch (e) {
    console.error("[welcome-test] update failed:", e);
    return { error: "L'enregistrement a échoué." };
  }
}
