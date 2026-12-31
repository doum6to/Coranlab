import { NextResponse } from "next/server";

import { takeIntentForResume } from "@/lib/checkout-reminder";
import { verifyEmailToken } from "@/lib/leads/unsub";
import { RESUME_EMAIL_COOKIE } from "@/lib/checkout-resume";
import { COMMENCER_PATHS } from "@/lib/commencer-paths";
import { PRICE_VARIANT_COOKIE } from "@/lib/price-test";

export const dynamic = "force-dynamic";

/**
 * The link of the unfinished-payment reminder. Brings the visitor back to the paywall with
 * their address already known and, if a price test runs, on the side they were on: the
 * price they see is the one the e-mail announced, even on another device. A link that is not
 * ours (bad signature) simply opens the onboarding.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const email = (url.searchParams.get("e") || "").trim().toLowerCase();
  const token = url.searchParams.get("t") || "";
  const home = new URL("/commencer", url.origin);
  if (!email || !verifyEmailToken(email, token)) return NextResponse.redirect(home);

  const intent = await takeIntentForResume(email);
  const target = new URL(COMMENCER_PATHS[intent?.locale ?? "fr"], url.origin);
  target.searchParams.set("step", "paywall");
  const res = NextResponse.redirect(target);
  // The address travels in a short-lived cookie, never in the URL (page addresses are seen by the ad pixel).
  res.cookies.set(RESUME_EMAIL_COOKIE, email, { path: "/", maxAge: 60 * 60 * 2, sameSite: "lax", httpOnly: true, secure: url.protocol === "https:" });
  if (intent?.variant) res.cookies.set(PRICE_VARIANT_COOKIE, intent.variant, { path: "/", maxAge: 60 * 60 * 24 * 90, sameSite: "lax" });
  return res;
}
