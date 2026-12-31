"use server";

import { tiktokClickMeta } from "@/lib/analytics/tiktok-click";

import { isAppGiftActive } from "@/lib/app-gift";
import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";

/**
 * Creates a Stripe Checkout session for the /85motscoran landing page.
 *
 * Two variants:
 *   - withApp = false → mode: "payment", one-time 9.99€. Comes with lifetime
 *                       app access while the gift runs (lib/app-gift.ts)
 *   - withApp = true  → mode: "subscription", 14.97€/month recurring
 *                       + 9.99€ one-time added to the first invoice
 *
 * No authentication is required: anonymous users can buy. Stripe collects the
 * customer email during checkout. The webhook handles email delivery and
 * optional account linking on subsequent signup.
 *
 * Stripe note: in `mode: "subscription"`, any `line_item` without `recurring`
 * is charged exactly once on the first invoice, which is what we want for the
 * combo (course + app).
 */
export async function createCourseCheckoutUrl(withApp: boolean) {
  try {
    const cancelUrl = absoluteUrl("/85motscoran");
    // session_id lets /merci fire CompletePayment with the SAME event_id as the
    // server webhook → TikTok dedupes (no double-counted conversion).
    const successUrl = absoluteUrl(
      `/85motscoran/merci?plan=${withApp ? "combo" : "course"}&session_id={CHECKOUT_SESSION_ID}`
    );

    if (!withApp) {
      const appGift = isAppGiftActive();
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "EUR",
              product_data: {
                name: "85 % des mots du Coran, le guide PDF",
                description: appGift
                  ? "Le PDF par mail, et l'app Quranlab offerte à vie."
                  : "Le PDF, envoyé par mail après le paiement.",
              },
              unit_amount: 999,
            },
          },
        ],
        metadata: { ...tiktokClickMeta(),
          productType: "course",
          // One-time payment + hasApp = lifetime access (lib/link-purchase.ts).
          hasApp: appGift ? "true" : "false",
          offer: "guide_85",
          locale: "fr",
        },
        custom_text: {
          submit: {
            message:
              "En payant, tu demandes à recevoir le PDF tout de suite et tu renonces à ton droit de rétractation de 14 jours.",
          },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
      });

      return { url: session.url };
    }

    // Combo : subscription mensuel + cours one-time sur la première facture.
    // En mode "subscription", Stripe accepte des line_items mixtes :
    //   - items avec `recurring` → items de l'abonnement
    //   - items sans `recurring` → ajoutés à la PREMIÈRE invoice uniquement
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "EUR",
            product_data: {
              name: "Application Quranlab : abonnement mensuel",
              description: "Accès premium à toutes les fonctionnalités.",
            },
            unit_amount: 1497,
            recurring: { interval: "month" },
          },
        },
        {
          quantity: 1,
          price_data: {
            currency: "EUR",
            product_data: {
              name: "Cours : 85% des mots du Coran (achat unique)",
              description: "Documents PDF envoyés par email après paiement.",
            },
            unit_amount: 999,
            // Pas de `recurring` → one-time, facturé sur la première invoice
          },
        },
      ],
      subscription_data: {
        metadata: { ...tiktokClickMeta(),
          productType: "course_plus_app",
        },
      },
      metadata: { ...tiktokClickMeta(),
        productType: "course",
        hasApp: "true",
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    return { url: session.url };
  } catch (error: any) {
    console.error("[CourseCheckout] Error:", error);
    return { error: error?.message || "Erreur inconnue" };
  }
}
