import "server-only";
import type Stripe from "stripe";

import { tiktokClickMeta } from "@/lib/analytics/tiktok-click";
import { getBooksContent } from "@/lib/books-content";
import { bookPurchaseType, isBookSlug } from "@/lib/books-shared";
import { getCommencerContent } from "@/lib/commencer-content";
import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";

/**
 * The offers of /commencer/merci (French only: the products are in French). Each one is a
 * normal Checkout Session, shown on the page or on Stripe's own page, on the e-mail of the
 * purchase that was just made so that everything lands on the same account. The webhook
 * delivers it: productType "arabic_course" or "book".
 */
const merciUrl = (originalSessionId: string) => `/commencer/merci?session_id=${encodeURIComponent(originalSessionId)}`;

async function productFor(item: string): Promise<{ name: string; description: string; amountCents: number; metadata: Record<string, string> } | null> {
  if (item === "arabic") {
    const { upsell } = await getCommencerContent();
    if (!upsell.enabled) return null;
    return { name: "Lire l'arabe en moins de 7h — Accès à vie", description: "21 cours en vidéo. Paiement unique.", amountCents: upsell.amountCents, metadata: { productType: "arabic_course" } };
  }
  if (!isBookSlug(item)) return null;
  const book = (await getBooksContent()).books.find((b) => b.slug === item);
  if (!book || book.includedWithPremium) return null;
  return { name: `${book.title} — ebook`, description: "Paiement unique. Lecture dans l'app Quranlab, à vie.", amountCents: book.amountCents, metadata: { productType: "book", bookSlug: item, bookType: bookPurchaseType(item), locale: "fr" } };
}

export async function createUpsellSession(item: string, originalSessionId: string, shown: "page" | "hosted"): Promise<Stripe.Checkout.Session | null> {
  const product = await productFor(item);
  if (!product) return null;

  let email: string | undefined;
  let customer: string | undefined;
  if (originalSessionId) {
    try {
      const orig = await stripe.checkout.sessions.retrieve(originalSessionId);
      email = orig.customer_details?.email || orig.customer_email || undefined;
      customer = typeof orig.customer === "string" ? orig.customer : undefined;
    } catch (e) {
      console.error("[upsell] original session lookup failed:", (e as Error)?.message || e);
    }
  }

  const done = absoluteUrl(`${merciUrl(originalSessionId)}&upsell=done&item=${item}&paid={CHECKOUT_SESSION_ID}`);
  return stripe.checkout.sessions.create({
    mode: "payment",
    locale: "fr",
    ...(customer ? { customer } : email ? { customer_email: email } : {}),
    line_items: [{ quantity: 1, price_data: { currency: "eur", product_data: { name: product.name, description: product.description }, unit_amount: Math.max(50, product.amountCents) } }],
    metadata: { ...tiktokClickMeta(), ...product.metadata, offer: "commencer_upsell" },
    // Leaving Stripe's page is not a "no": the offer is still there when they come back.
    ...(shown === "page" ? { ui_mode: "embedded" as const, return_url: done } : { success_url: done, cancel_url: absoluteUrl(merciUrl(originalSessionId)) }),
  });
}

/**
 * Back from a payment. Some methods (Klarna, a bank page) also come back when the payment was
 * given up: the session is then still open, and nothing was bought.
 */
export async function upsellWasPaid(sessionId: string): Promise<boolean> {
  try {
    return (await stripe.checkout.sessions.retrieve(sessionId, {}, { timeout: 4000, maxNetworkRetries: 0 })).status === "complete";
  } catch (e) {
    // No answer from Stripe: coming back normally means it was paid, and offering the same product again could make them pay twice.
    console.error("[upsell] payment lookup failed:", (e as Error)?.message || e);
    return true;
  }
}
