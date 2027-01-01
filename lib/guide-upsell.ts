import "server-only";
import type Stripe from "stripe";
import { and, eq } from "drizzle-orm";

import db from "@/db/drizzle";
import { coursePurchase } from "@/db/schema";
import { tiktokClickMeta } from "@/lib/analytics/tiktok-click";
import { getBooksContent } from "@/lib/books-content";
import { bookPurchaseType, type BookSlug } from "@/lib/books-shared";
import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";

/**
 * The offer of /85motscoran/merci: the du'as book, cheaper than in the Boutique for someone who
 * has just bought the 85% guide. The webhook delivers it like any other book (productType "book"),
 * on the e-mail of the guide.
 */
const SLUG: BookSlug = "dous";
const PRICE_CENTS = 1499;

export type GuideOffer = { amountCents: number; priceLabel: string; /** Boutique price, when it is higher. */ shopLabel: string | null };
export type GuideOfferState = { state: "offer"; offer: GuideOffer } | { state: "bought" } | { state: "none" };

const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: cents % 100 ? 2 : 0 })}\u00a0€`;

async function currentOffer(): Promise<GuideOffer | null> {
  const book = (await getBooksContent()).books.find((b) => b.slug === SLUG);
  if (!book || book.includedWithPremium) return null;
  const amountCents = Math.max(50, Math.min(PRICE_CENTS, book.amountCents));
  return { amountCents, priceLabel: euros(amountCents), shopLabel: book.amountCents > amountCents ? euros(book.amountCents) : null };
}

/** The guide's own checkout, paid. Anything else gets no offer. */
async function guideBuyer(sessionId: string): Promise<{ email: string; customer?: string } | null> {
  if (!/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) return null;
  const session = await stripe.checkout.sessions.retrieve(sessionId, {}, { timeout: 5000, maxNetworkRetries: 1 });
  const email = session.customer_details?.email || session.customer_email;
  if (session.payment_status !== "paid" || session.metadata?.offer !== "guide_85" || !email) return null;
  return { email: email.toLowerCase(), customer: typeof session.customer === "string" ? session.customer : undefined };
}

const ownsBook = async (email: string) =>
  (await db.select({ id: coursePurchase.id }).from(coursePurchase).where(and(eq(coursePurchase.email, email), eq(coursePurchase.productType, bookPurchaseType(SLUG)))).limit(1)).length > 0;

/** Back from the payment of the book. Klarna or a bank page also comes back when it was given up. */
async function bookWasPaid(sessionId: string, email: string): Promise<boolean> {
  if (!/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) return false;
  const session = await stripe.checkout.sessions.retrieve(sessionId, {}, { timeout: 5000, maxNetworkRetries: 1 });
  return session.status === "complete" && session.metadata?.bookSlug === SLUG && (session.customer_details?.email || session.customer_email)?.toLowerCase() === email;
}

/** What the thank-you page shows. A failure shows the plain page: the guide is paid, nothing must worry its buyer. */
export async function guideOfferState(guideSession: string | undefined, paidSession: string | undefined): Promise<GuideOfferState> {
  if (!guideSession) return { state: "none" };
  try {
    const [buyer, offer] = await Promise.all([guideBuyer(guideSession), currentOffer()]);
    if (!buyer) return { state: "none" };
    // Right after the payment the webhook may not have run yet: Stripe's own answer counts as well.
    const [owned, paid] = await Promise.all([ownsBook(buyer.email), paidSession ? bookWasPaid(paidSession, buyer.email) : false]);
    if (owned || paid) return { state: "bought" };
    return offer ? { state: "offer", offer } : { state: "none" };
  } catch (e) {
    console.error("[guide-upsell] offer lookup failed:", (e as Error)?.message || e);
    return { state: "none" };
  }
}

/** One payment for the book, over the page or on Stripe's own page. */
export async function createGuideUpsellSession(guideSession: string, shown: "page" | "hosted"): Promise<Stripe.Checkout.Session | null> {
  const [buyer, offer] = await Promise.all([guideBuyer(guideSession), currentOffer()]);
  if (!buyer || !offer || (await ownsBook(buyer.email))) return null;

  // No `plan` here: the guide's own sale must not be reported to TikTok a second time.
  const merci = `/85motscoran/merci?session_id=${encodeURIComponent(guideSession)}`;
  const done = absoluteUrl(`${merci}&paid={CHECKOUT_SESSION_ID}`);
  return stripe.checkout.sessions.create({
    mode: "payment",
    locale: "fr",
    ...(buyer.customer ? { customer: buyer.customer } : { customer_email: buyer.email }),
    line_items: [{ quantity: 1, price_data: { currency: "eur", product_data: { name: "Le livre des du'as", description: "Paiement unique. À lire dans l'app Quranlab, à vie." }, unit_amount: offer.amountCents } }],
    metadata: { ...tiktokClickMeta(), productType: "book", bookSlug: SLUG, bookType: bookPurchaseType(SLUG), locale: "fr", offer: "guide_85_upsell" },
    custom_text: { submit: { message: "En payant, tu demandes à lire le livre tout de suite et tu renonces à ton droit de rétractation de 14 jours." } },
    ...(shown === "page" ? { ui_mode: "embedded" as const, return_url: done } : { success_url: done, cancel_url: absoluteUrl(merci) }),
  });
}
