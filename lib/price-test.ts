import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";

import db from "@/db/drizzle";
import { appSetting } from "@/db/schema";

/**
 * Price test of the onboarding paywall: half of the visitors see the usual price, the other
 * half a second price, for the same one-time lifetime access. Who sees which is decided once
 * per browser by the `ql_pv` cookie (set by the middleware, "A" or "B"), so a visitor keeps
 * the same price from the paywall to the payment and on every later visit.
 *
 * The amount charged is always decided here, on the server, from that cookie and the saved
 * settings: nothing the browser sends can set a price.
 */
export type PriceTest = { enabled: boolean; /** Price of variant B, in minor units. */ amountCents: number; /** When the test was switched on (ISO): results are counted from here. */ startedAt: string | null };
export type PriceVariant = "A" | "B";

export const PRICE_TEST_KEY = "commencer_price_test";
export const PRICE_VARIANT_COOKIE = "ql_pv";
export const PRICE_TEST_DEFAULT: PriceTest = { enabled: false, amountCents: 2900, startedAt: null };
/** Bounds of a test price, in minor units: a typo in the admin must not charge 2 cents or 2,000 euros. */
export const PRICE_TEST_MIN = 500;
export const PRICE_TEST_MAX = 20000;

export function cleanPriceTest(raw: unknown): PriceTest {
  const v = (raw ?? {}) as Partial<PriceTest>;
  const amount = Math.round(Number(v.amountCents));
  return {
    enabled: v.enabled === true,
    amountCents: Number.isFinite(amount) && amount >= PRICE_TEST_MIN && amount <= PRICE_TEST_MAX ? amount : PRICE_TEST_DEFAULT.amountCents,
    startedAt: typeof v.startedAt === "string" && !Number.isNaN(Date.parse(v.startedAt)) ? v.startedAt : null,
  };
}

export async function getPriceTest(): Promise<PriceTest> {
  try {
    const row = await db.query.appSetting.findFirst({ where: eq(appSetting.key, PRICE_TEST_KEY) });
    return row?.value ? cleanPriceTest(JSON.parse(row.value)) : PRICE_TEST_DEFAULT;
  } catch (e) {
    console.error("[price-test] read failed, test considered off:", e);
    return PRICE_TEST_DEFAULT; // a failure must fall back to the usual price
  }
}

export async function savePriceTest(next: PriceTest): Promise<void> {
  const value = JSON.stringify(cleanPriceTest(next));
  await db.insert(appSetting).values({ key: PRICE_TEST_KEY, value }).onConflictDoUpdate({ target: appSetting.key, set: { value, updatedAt: new Date() } });
}

/** This visitor's side of the test, from their cookie. Anything unexpected is the usual price. */
export function visitorVariant(): PriceVariant {
  try {
    return cookies().get(PRICE_VARIANT_COOKIE)?.value === "B" ? "B" : "A";
  } catch {
    return "A";
  }
}

/** What this visitor pays: the test price for variant B while the test runs, the usual price otherwise. */
export function priceFor(baseCents: number, test: PriceTest, variant: PriceVariant): number {
  return test.enabled && variant === "B" ? test.amountCents : baseCents;
}
