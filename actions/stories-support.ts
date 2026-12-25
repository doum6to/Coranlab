"use server";

import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { STORIES } from "@/lib/stories/config";
import { cleanDisplayName } from "@/lib/stories/donations";
import { cancelMonthlySupport, sendManageLinks, verifyMonthly } from "@/lib/stories/monthly";

/**
 * Stripe Checkout for a support payment on the pixel stories site, once or every month. The
 * amount is chosen by the visitor, within bounds checked here. The webhook recognises these
 * payments by productType "donation" and only records them (lib/stories/donations.ts): it
 * never creates an account, a course purchase or a Quranlab subscription.
 */
export async function createSupportCheckout(input: { amountEuros: number; name?: string; showName?: boolean; monthly?: boolean }): Promise<{ url: string } | { error: string }> {
  const monthly = input?.monthly === true;
  const amountCents = Math.round(Number(input?.amountEuros) * 100);
  const max = (monthly ? STORIES.maxMonthlyEuros : STORIES.maxEuros) * 100;
  if (!Number.isFinite(amountCents) || amountCents < STORIES.minEuros * 100 || amountCents > max) return { error: "amount" };
  const displayName = input?.showName ? cleanDisplayName(input.name) : null;
  const metadata = { productType: "donation", site: "stories", ...(displayName ? { display_name: displayName } : {}) };
  try {
    const session = await stripe.checkout.sessions.create({
      mode: monthly ? "subscription" : "payment",
      locale: "fr",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: STORIES.currency.toLowerCase(),
          product_data: monthly
            ? { name: `Soutien mensuel · ${STORIES.name}`, description: "Chaque mois, sans engagement. S'arrête quand tu veux depuis le lien reçu par e-mail." }
            : { name: `Soutien · ${STORIES.name}`, description: "Paiement unique. Finance la fabrication des prochains épisodes." },
          unit_amount: amountCents,
          ...(monthly ? { recurring: { interval: "month" as const } } : {}),
        },
      }],
      metadata: { ...metadata, ...(monthly ? { monthly: "1" } : {}) },
      // The subscription carries the same marks: every later invoice is recognised through them.
      ...(monthly ? { subscription_data: { metadata } } : {}),
      success_url: absoluteUrl(`${STORIES.base}/merci?session_id={CHECKOUT_SESSION_ID}`),
      cancel_url: absoluteUrl(`${STORIES.base}/soutenir`),
    });
    return session.url ? { url: session.url } : { error: "stripe" };
  } catch (e) {
    console.error("[stories] checkout failed:", (e as Error)?.message || e);
    return { error: "stripe" };
  }
}

/** Stops a monthly support. Needs the signed link of the e-mail: an id alone is not enough. */
export async function stopMonthlySupport(input: { subscriptionId: string; key: string }): Promise<{ ok: boolean }> {
  if (!verifyMonthly(input?.subscriptionId, input?.key)) return { ok: false };
  return { ok: await cancelMonthlySupport(input.subscriptionId) };
}

/** Sends the manage link to an address. Always answers the same, whether a support exists or not. */
export async function requestManageLink(input: { email: string }): Promise<{ ok: true }> {
  if (typeof input?.email === "string") await sendManageLinks(input.email);
  return { ok: true };
}
