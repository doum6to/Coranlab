"use server";

import { tiktokClickMeta } from "@/lib/analytics/tiktok-click";

import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { commencerContentFor } from "@/lib/commencer-content";
import { COMMENCER_PATHS } from "@/lib/commencer-paths";
import { isPaywallCurrency, type PaywallCurrency } from "@/lib/geo-currency";
import { getPriceTest, priceFor, visitorVariant } from "@/lib/price-test";
import { getWelcomeTest, visitorSide } from "@/lib/welcome-test";
import { noteCheckoutStarted, requestCheckoutLink } from "@/lib/checkout-reminder";
import { captureFunnelLead } from "@/actions/funnel-lead";

/**
 * Stripe Checkout for the /commencer paywall — a ONE-TIME lifetime payment
 * (no trial, no subscription). Reuses the anonymous course pipeline
 * (productType "course" + hasApp "true"): the webhook records a
 * course_purchase, emails the buyer a "create your account" link and
 * linkCoursePurchaseByEmail() grants lifetime Premium on signup.
 */
type Locale = "fr" | "en" | "es";

/** What the payment page and the receipt say. */
const PRODUCT: Record<Locale, { name: string; description: string }> = {
  fr: { name: "Quranlab Premium — Accès à vie", description: "Paiement unique. Toutes les leçons, à vie, sans abonnement." },
  en: { name: "Quranlab Premium — Lifetime access", description: "One-time payment. Every lesson, for life, no subscription." },
  es: { name: "Quranlab Premium — Acceso de por vida", description: "Pago único. Todas las lecciones, de por vida, sin suscripción." },
};

/** What both flows (hosted page and on-page sheet) charge: the same one-time lifetime purchase. */
async function sessionParams(email: string | undefined, locale: Locale, currencyIn: PaywallCurrency) {
  // Same amount (e.g. 1499 minor units) charged in the visitor's currency.
  const currency: PaywallCurrency = isPaywallCurrency(currencyIn) ? currencyIn : "EUR";
  const { paywall } = await commencerContentFor(locale);
  // Price test: this visitor's side decides the amount, here on the server.
  const test = await getPriceTest();
  const variant = visitorVariant();
  const welcome = (await getWelcomeTest()).mode === "test" ? visitorSide() : null;
  const amountCents = priceFor(paywall.amountCents, test, variant);
  const base = COMMENCER_PATHS[locale] ?? COMMENCER_PATHS.fr;
  const doneUrl = absoluteUrl(`${base}/merci?session_id={CHECKOUT_SESSION_ID}&value=${(amountCents / 100).toFixed(2)}&cur=${currency}`);
  const params = {
    mode: "payment" as const,
    locale,
    ...(email ? { customer_email: email } : {}),
    line_items: [{
      quantity: 1,
      price_data: {
        currency: currency.toLowerCase(),
        product_data: {
          ...(PRODUCT[locale] ?? PRODUCT.fr),
        },
        unit_amount: amountCents,
      },
    }],
    metadata: { ...tiktokClickMeta(), productType: "course", hasApp: "true", offer: "commencer", plan: "lifetime", locale, currency, ...(test.enabled ? { price_variant: variant } : {}), ...(welcome ? { welcome } : {}) },
  };
  return { params, doneUrl, base };
}

/** Hosted Stripe page (redirect). Kept as the fallback of the on-page sheet. */
export async function createCommencerCheckout(email?: string, locale: Locale = "fr", currencyIn: PaywallCurrency = "EUR") {
  try {
    const { params, doneUrl, base } = await sessionParams(email, locale, currencyIn);
    const session = await stripe.checkout.sessions.create({
      ...params,
      success_url: doneUrl,
      cancel_url: absoluteUrl(`${base}?step=paywall`),
    });
    return { url: session.url };
  } catch (error: any) {
    console.error("[CommencerCheckout] Error:", error);
    return { error: error?.message || "Erreur inconnue" };
  }
}

/**
 * Same purchase, paid without leaving the paywall: Stripe Embedded Checkout
 * shown in a sheet (Apple Pay, Google Pay, Link, Klarna, card — whatever the
 * Stripe account offers). It is the same Checkout Session object as the hosted
 * page, so the webhook, the thank-you page and the upsells work unchanged.
 */
export async function createCommencerEmbeddedCheckout(email?: string, locale: Locale = "fr", currencyIn: PaywallCurrency = "EUR"): Promise<{ clientSecret: string | null } | { error: string }> {
  try {
    const { params, doneUrl } = await sessionParams(email, locale, currencyIn);
    const session = await stripe.checkout.sessions.create({ ...params, ui_mode: "embedded", return_url: doneUrl });
    return { clientSecret: session.client_secret };
  } catch (error: any) {
    console.error("[CommencerEmbeddedCheckout] Error:", error);
    return { error: error?.message || "Erreur inconnue" };
  }
}

/**
 * Called when a visitor whose e-mail is known opens the payment. Keeps what the reminder of
 * the next morning needs (lib/checkout-reminder.ts) and marks the lead as having reached the
 * payment. Best effort: the payment never waits for it.
 */
export async function noteCommencerCheckoutStarted(email: string, locale: Locale = "fr", currencyIn: PaywallCurrency = "EUR"): Promise<void> {
  try {
    const test = await getPriceTest();
    await Promise.all([
      noteCheckoutStarted({ email, locale, currency: currencyIn, variant: test.enabled ? visitorVariant() : null }),
      captureFunnelLead({ email, locale, stage: "checkout", source: locale === "fr" ? "commencer" : `commencer_${locale}` }),
    ]);
  } catch (e) {
    console.error("[CommencerCheckout] start not recorded:", (e as Error)?.message || e);
  }
}

/** "Send me the link" after closing the payment. False when no message will go out. */
export async function requestCommencerLink(email: string, locale: Locale = "fr", currencyIn: PaywallCurrency = "EUR"): Promise<boolean> {
  try {
    const test = await getPriceTest();
    return await requestCheckoutLink({ email, locale, currency: currencyIn, variant: test.enabled ? visitorVariant() : null });
  } catch (e) {
    console.error("[CommencerCheckout] link not recorded:", (e as Error)?.message || e);
    return false;
  }
}
