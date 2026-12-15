"use server";

import { tiktokClickMeta } from "@/lib/analytics/tiktok-click";

import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { getServerStrings } from "@/lib/i18n/server-t";

/**
 * Creates a Stripe Checkout session for the 7-day free trial subscription,
 * immediately after a user signs up from `/85motscoran`.
 *
 * Differs from `createStripeUrl()` (in user-subscription.ts):
 * - No existing-subscription check (freshly signed-up users have none)
 * - No auth() call (the caller already knows the userId and email from the
 *   signup flow; we avoid a round-trip through Supabase session)
 *
 * Stripe collects the CB during checkout but charges 0€ today. Auto-bills
 * 14,97€/month starting on day 7 unless the user cancels from the Billing
 * Portal or via their account settings.
 */
export async function createTrialCheckoutUrl(params: {
  userId: string;
  email: string;
}) {
  const { t, locale } = getServerStrings();
  try {
    const { userId, email } = params;

    // Land on the reconciliation route (not /learn directly) so the
    // subscription is written to our DB before the user reaches the app —
    // otherwise the async webhook may not have run yet and premium would
    // appear locked. Stripe substitutes {CHECKOUT_SESSION_ID} at redirect.
    const successUrl = absoluteUrl(
      "/api/stripe/sync?session_id={CHECKOUT_SESSION_ID}",
    );
    const cancelUrl = absoluteUrl("/auth/signup?trial=true");

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      locale,
      customer_email: email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "EUR",
            product_data: {
              name: t.stripe.nameTrialSignup,
              description: t.stripe.descTrialSignup,
            },
            unit_amount: 1497,
            recurring: { interval: "month" },
          },
        },
      ],
      subscription_data: {
        trial_period_days: 7,
        metadata: { ...tiktokClickMeta(),
          userId,
          plan: "monthly_trial",
          locale,
        },
      },
      metadata: { ...tiktokClickMeta(),
        userId,
        plan: "monthly_trial",
        locale,
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    return { url: session.url };
  } catch (error: any) {
    console.error("[TrialCheckout] Error:", error);
    return { error: error?.message || t.server.unknown };
  }
}
