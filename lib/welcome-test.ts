import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";

import db from "@/db/drizzle";
import { appSetting } from "@/db/schema";
import type { CmStep } from "@/lib/commencer-shared";

/**
 * Test of the first screen of the onboarding. Side A is the welcome with Koji (his greeting
 * and the promise); side B opens straight on the first word of the mini-lesson. Both are
 * readable as soon as the page arrives. Sides are drawn once per browser (`ql_wv` cookie, set by the
 * middleware), independently of the price test, so each test can be read on its own.
 */
export type WelcomeSide = "A" | "B";
export type WelcomeTest = { /** "test": half and half. "A" / "B": everyone gets that one. */ mode: "test" | WelcomeSide; /** Results are counted from here (ISO). */ startedAt: string };

export const WELCOME_TEST_KEY = "commencer_welcome_test";
export const WELCOME_COOKIE = "ql_wv";
const DEFAULT: WelcomeTest = { mode: "test", startedAt: "2026-12-31T00:30:00.000Z" };

function clean(raw: unknown): WelcomeTest {
  const v = (raw ?? {}) as Partial<WelcomeTest>;
  return {
    mode: v.mode === "A" || v.mode === "B" || v.mode === "test" ? v.mode : DEFAULT.mode,
    startedAt: typeof v.startedAt === "string" && !Number.isNaN(Date.parse(v.startedAt)) ? v.startedAt : DEFAULT.startedAt,
  };
}

export async function getWelcomeTest(): Promise<WelcomeTest> {
  try {
    const row = await db.query.appSetting.findFirst({ where: eq(appSetting.key, WELCOME_TEST_KEY) });
    return row?.value ? clean(JSON.parse(row.value)) : DEFAULT;
  } catch (e) {
    console.error("[welcome-test] read failed, usual welcome shown:", e);
    return { ...DEFAULT, mode: "A" };
  }
}

export async function saveWelcomeTest(next: WelcomeTest): Promise<void> {
  const value = JSON.stringify(clean(next));
  await db.insert(appSetting).values({ key: WELCOME_TEST_KEY, value }).onConflictDoUpdate({ target: appSetting.key, set: { value, updatedAt: new Date() } });
}

export function visitorSide(): WelcomeSide {
  try {
    return cookies().get(WELCOME_COOKIE)?.value === "B" ? "B" : "A";
  } catch {
    return "A";
  }
}

export type Welcome = { direct: boolean; /** Side to count this visit on; null when it is not part of the test. */ side: WelcomeSide | null; /** Opened by the owner to look at one of the two (?accueil=koji or ?accueil=direct): not counted. */ preview: boolean };

/** What this visitor sees first. A visit that starts further on (link of an e-mail) is not counted. */
export function welcomeFor(test: WelcomeTest, steps: CmStep[], params?: { step?: string; accueil?: string }): Welcome {
  const lesson = steps.some((s) => s.type === "lesson" && s.cards.length > 0);
  if (!lesson) return { direct: false, side: null, preview: false };
  if (params?.accueil === "direct" || params?.accueil === "koji") return { direct: params.accueil === "direct", side: null, preview: true };
  const side = test.mode === "test" ? visitorSide() : test.mode;
  return { direct: side === "B", side: test.mode === "test" && !params?.step ? side : null, preview: false };
}
