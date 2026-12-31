import { cookies, headers } from "next/headers";

import { LocaleProvider } from "@/components/i18n/locale-provider";
import { RESUME_EMAIL_COOKIE } from "@/lib/checkout-resume";
import { commencerContentFor } from "@/lib/commencer-content";
import { currencyForCountry } from "@/lib/geo-currency";
import { getPriceTest, priceFor, visitorVariant } from "@/lib/price-test";
import { getWelcomeTest, welcomeFor } from "@/lib/welcome-test";

import { CommencerOnboarding } from "./onboarding";

export type StaticOnboardingParams = { step?: string; accueil?: string };

/** Onboarding + lifetime paywall in English (/start) and Spanish (/empezar): static content, no upsells. */
export async function StaticOnboarding({ locale, searchParams }: { locale: "en" | "es"; searchParams?: StaticOnboardingParams }) {
  // Price test: the paywall shows the price of this visitor's side (see lib/price-test.ts).
  const [base, test, welcomeTest] = await Promise.all([commencerContentFor(locale), getPriceTest(), getWelcomeTest()]);
  const welcome = welcomeFor(welcomeTest, base.steps, searchParams);
  const variant = visitorVariant();
  // Back from the reminder e-mail: the address is already known (set by /api/leads/resume).
  const resumeEmail = cookies().get(RESUME_EMAIL_COOKIE)?.value || undefined;
  const content = { ...base, paywall: { ...base.paywall, amountCents: priceFor(base.paywall.amountCents, test, variant) } };
  return (
    <LocaleProvider locale={locale}>
      <CommencerOnboarding currency={currencyForCountry(headers().get("x-vercel-ip-country") || headers().get("cf-ipcountry"))} content={content} welcome={welcome} priceVariant={test.enabled ? variant : null} locale={locale} initialStep={searchParams?.step} initialEmail={resumeEmail} />
    </LocaleProvider>
  );
}
