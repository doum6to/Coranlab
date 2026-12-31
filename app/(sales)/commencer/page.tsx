import type { Metadata, Viewport } from "next";

import { cookies, headers } from "next/headers";

import { RivePreloads } from "@/components/rive-preloads";
import { currencyForCountry } from "@/lib/geo-currency";
import { getPriceTest, priceFor, visitorVariant } from "@/lib/price-test";
import { RESUME_EMAIL_COOKIE } from "@/lib/checkout-resume";
import { getCommencerContent } from "@/lib/commencer-content";
import { getWelcomeTest, welcomeFor } from "@/lib/welcome-test";

import { CommencerOnboarding } from "./onboarding";

// Country detection reads request headers → rendered per request.
export const dynamic = "force-dynamic";

// The funnel is white up to the top edge: the browser bar matches it.
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export const metadata: Metadata = {
  title: "Comprends le Coran — Quranlab",
  robots: { index: false, follow: false },
};

export default async function CommencerPage({ searchParams }: { searchParams?: { step?: string; accueil?: string } }) {
  const [base, test, welcomeTest] = await Promise.all([getCommencerContent(), getPriceTest(), getWelcomeTest()]);
  const welcome = welcomeFor(welcomeTest, base.steps, searchParams);
  // Price test: the paywall shows the price of this visitor's side (see lib/price-test.ts).
  const variant = visitorVariant();
  // Back from the reminder e-mail: the address is already known (set by /api/leads/resume).
  const resumeEmail = cookies().get(RESUME_EMAIL_COOKIE)?.value || undefined;
  const content = { ...base, paywall: { ...base.paywall, amountCents: priceFor(base.paywall.amountCents, test, variant) } };
  return (
    <>
      {!welcome.direct && <RivePreloads />}
      <CommencerOnboarding currency={currencyForCountry(headers().get("x-vercel-ip-country") || headers().get("cf-ipcountry"))} content={content} welcome={welcome} priceVariant={test.enabled ? variant : null} initialStep={searchParams?.step} initialEmail={resumeEmail} />
    </>
  );
}
