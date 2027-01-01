import "server-only";
import type Stripe from "stripe";
import { and, eq } from "drizzle-orm";

import db from "@/db/drizzle";
import { analyticsEvent } from "@/db/schema";
import { asCommencerLocale, COMMENCER_PATHS } from "@/lib/commencer-paths";

/** Landing path a checkout variant belongs to (for per-landing attribution). */
function pathForVariant(variant: string | undefined): string {
  if (variant === "tiktok") return "/comprendre-le-coran";
  if (variant === "tiktokB") return "/comprendre-le-coran-b";
  if (variant === "coran") return "/coran";
  if (variant === "v4" || variant === "funnelB") return "/offre-a-vie-v4";
  return "/offre-a-vie";
}

/**
 * Records a server-side "purchase" analytics event for a lifetime-offer
 * Checkout Session, attributed to the landing it came from (via the
 * `variant` metadata set at checkout creation).
 *
 * Idempotent per Stripe session: the session id is stored in `session_id` and
 * we skip if a purchase event already exists for it — so the webhook AND the
 * /merci reconcile (and Stripe retries) can all call this without ever
 * double-counting a sale. Best-effort: never throws.
 */
export async function recordPurchaseEvent(session: Stripe.Checkout.Session) {
  try {
    // Already recorded for this checkout session? → stop (dedupe).
    const existing = await db
      .select({ id: analyticsEvent.id })
      .from(analyticsEvent)
      .where(
        and(
          eq(analyticsEvent.event, "purchase"),
          eq(analyticsEvent.sessionId, session.id),
        ),
      )
      .limit(1);
    if (existing.length > 0) return;

    const variant = (session.metadata?.variant as string) || "v3";
    // Newer funnels identify themselves with `offer` rather than `variant`.
    const offer = session.metadata?.offer as string | undefined;
    const path =
      offer === "commencer"
        ? COMMENCER_PATHS[asCommencerLocale(session.metadata?.locale)]
        : offer === "pack_coran"
          ? "/pack-coran"
          : offer === "coran_ebook30"
            ? "/coran-30-jours"
            : offer === "guide_85"
              ? "/85motscoran"
              : pathForVariant(variant);
    await db.insert(analyticsEvent).values({
      event: "purchase",
      path,
      locale: (session.metadata?.locale as string) || null,
      sessionId: session.id,
      meta: JSON.stringify({
        variant,
        ...(session.metadata?.price_variant ? { price_variant: session.metadata.price_variant } : {}),
        ...(session.metadata?.welcome ? { welcome: session.metadata.welcome } : {}),
        amount:
          typeof session.amount_total === "number"
            ? session.amount_total / 100
            : null,
        currency: session.currency || null,
      }),
    });
  } catch (e) {
    console.error("[analytics] recordPurchaseEvent failed:", e);
  }
}

/**
 * A sale beyond the lifetime access: the reading course or a book, from the thank-you page or
 * the Boutique. Kept under its own name so that it never enters the sales of the main offer,
 * nor the price and welcome tests. Once per Stripe session; never throws.
 */
export async function recordAddonEvent(session: Stripe.Checkout.Session, item: string) {
  try {
    const known = await db.select({ id: analyticsEvent.id }).from(analyticsEvent).where(and(eq(analyticsEvent.event, "addon_purchase"), eq(analyticsEvent.sessionId, session.id))).limit(1);
    if (known.length) return;
    const offer = session.metadata?.offer || "page";
    await db.insert(analyticsEvent).values({
      event: "addon_purchase",
      path: offer === "commencer_upsell" ? "/commencer/merci" : offer === "guide_85_upsell" ? "/85motscoran/merci" : offer === "boutique" ? "/boutique" : "/lire-larabe",
      locale: session.metadata?.locale || null,
      sessionId: session.id,
      meta: JSON.stringify({ item, offer, amount: (session.amount_total ?? 0) / 100, currency: session.currency || null }),
    });
  } catch (e) {
    console.error("[analytics] recordAddonEvent failed:", e);
  }
}
