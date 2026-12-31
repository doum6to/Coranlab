"use server";

import { tiktokClickMeta } from "@/lib/analytics/tiktok-click";

import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { currentUser } from "@/lib/supabase/server";
import { getBooksContent } from "@/lib/books-content";
import { bookPurchaseType, isBookSlug, localizeBook } from "@/lib/books-shared";
import { getRequestLocale } from "@/lib/i18n/request-locale";

/**
 * One-time Stripe Checkout for a single ebook, from the Boutique (the offers of the thank-you
 * page are in lib/upsell-sessions.ts). The webhook records a
 * course_purchase row with product_type "book_<slug>" on the buyer's email;
 * the Boutique then unlocks the reader for the account with that email.
 */
export async function createBookCheckout(slug: string) {
  try {
    if (!isBookSlug(slug)) return { error: "Livre inconnu." };
    const locale = getRequestLocale();
    const { books } = await getBooksContent();
    const book = localizeBook(books.find((b) => b.slug === slug)!, locale);

    const user = await currentUser();
    const email = user?.emailAddresses?.[0]?.emailAddress?.toLowerCase();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale,
      ...(email ? { customer_email: email } : {}),
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "eur",
          product_data: { name: `${book.title} — ebook`, description: "Paiement unique. Lecture dans l'app Quranlab, à vie." },
          unit_amount: Math.max(50, book.amountCents),
        },
      }],
      metadata: { ...tiktokClickMeta(), productType: "book", bookSlug: slug, bookType: bookPurchaseType(slug), offer: "boutique", locale },
      success_url: absoluteUrl(`/boutique?bought=${slug}`),
      cancel_url: absoluteUrl("/boutique"),
    });
    return { url: session.url };
  } catch (error: any) {
    console.error("[BookCheckout] Error:", error);
    return { error: error?.message || "Erreur inconnue" };
  }
}
