import type { Metadata, Viewport } from "next";

import { cookies, headers } from "next/headers";

import { RivePreloads } from "@/components/rive-preloads";
import { currencyForCountry } from "@/lib/geo-currency";
import { getPriceTest, priceFor, visitorVariant } from "@/lib/price-test";
import { RESUME_EMAIL_COOKIE } from "@/lib/checkout-resume";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { COMMENCER_EN } from "@/lib/commencer-en";
import { getWelcomeTest, welcomeFor } from "@/lib/welcome-test";

import { CommencerOnboarding } from "../commencer/onboarding";

// Country detection reads request headers → rendered per request.
export const dynamic = "force-dynamic";

// The funnel is white up to the top edge: the browser bar matches it.
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export const metadata: Metadata = {
  title: "Understand the Qur'an — Quranlab",
  robots: { index: false, follow: false },
};

/** English onboarding + lifetime paywall at /start (static content, no upsells). */
export default async function CommencerEnPage({ searchParams }: { searchParams?: { step?: string; accueil?: string } }) {
  // Price test: the paywall shows the price of this visitor's side (see lib/price-test.ts).
  const [test, welcomeTest] = await Promise.all([getPriceTest(), getWelcomeTest()]);
  const welcome = welcomeFor(welcomeTest, COMMENCER_EN.steps, searchParams);
  const variant = visitorVariant();
  // Back from the reminder e-mail: the address is already known (set by /api/leads/resume).
  const resumeEmail = cookies().get(RESUME_EMAIL_COOKIE)?.value || undefined;
  const content = { ...COMMENCER_EN, paywall: { ...COMMENCER_EN.paywall, amountCents: priceFor(COMMENCER_EN.paywall.amountCents, test, variant) } };
  return (
    <LocaleProvider locale="en">
      {!welcome.direct && <RivePreloads />}
      <CommencerOnboarding currency={currencyForCountry(headers().get("x-vercel-ip-country") || headers().get("cf-ipcountry"))} content={content} welcome={welcome} priceVariant={test.enabled ? variant : null} locale="en" initialStep={searchParams?.step} initialEmail={resumeEmail} />
    </LocaleProvider>
  );
}
