"use server";

import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { STORIES } from "@/lib/stories/config";
import { cleanDisplayName } from "@/lib/stories/donations";

/**
 * Stripe Checkout for a one-time support payment on the pixel stories site. The amount is
 * chosen by the visitor, within bounds checked here. The webhook recognises the payment by
 * productType "donation" and records it (lib/stories/donations.ts): it never creates an
 * account, a course purchase or a subscription.
 */
export async function createSupportCheckout(input: { amountEuros: number; name?: string; showName?: boolean }): Promise<{ url: string } | { error: string }> {
  const amountCents = Math.round(Number(input?.amountEuros) * 100);
  if (!Number.isFinite(amountCents) || amountCents < STORIES.minEuros * 100 || amountCents > STORIES.maxEuros * 100) return { error: "amount" };
  const displayName = input?.showName ? cleanDisplayName(input.name) : null;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: STORIES.currency.toLowerCase(),
          product_data: { name: `Soutien · ${STORIES.name}`, description: "Paiement unique. Finance la fabrication des prochains épisodes." },
          unit_amount: amountCents,
        },
      }],
      metadata: { productType: "donation", site: "stories", ...(displayName ? { display_name: displayName } : {}) },
      success_url: absoluteUrl(`${STORIES.base}/merci?session_id={CHECKOUT_SESSION_ID}`),
      cancel_url: absoluteUrl(`${STORIES.base}/soutenir`),
    });
    return session.url ? { url: session.url } : { error: "stripe" };
  } catch (e) {
    console.error("[stories] checkout failed:", (e as Error)?.message || e);
    return { error: "stripe" };
  }
}
