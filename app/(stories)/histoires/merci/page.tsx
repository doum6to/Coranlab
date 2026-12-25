import type { Metadata } from "next";
import Link from "next/link";

import { HEART, PixelIcon } from "@/components/stories/pixel-icon";
import { BurstScene } from "@/components/stories/scene-views";
import { STORIES, STORIES_COPY, euros } from "@/lib/stories/config";
import { recordDonation } from "@/lib/stories/donations";
import { stripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Merci" };

const T = STORIES_COPY.thanks;

/**
 * Where Stripe sends the supporter back. The payment is read from Stripe (never from the
 * address) and recorded here too, so the counter is right even if the webhook is late; the
 * record is made once whatever arrives first.
 */
async function confirmed(sessionId: string | undefined): Promise<number | null> {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.productType !== "donation" || session.payment_status !== "paid" || !session.amount_total) return null;
    await recordDonation({ sessionId: session.id, amountCents: session.amount_total, currency: session.currency ?? "eur", displayName: session.metadata.display_name ?? null });
    return session.amount_total;
  } catch (e) {
    console.error("[stories] thank-you check failed:", (e as Error)?.message || e);
    return null;
  }
}

export default async function ThanksPage({ searchParams }: { searchParams?: { session_id?: string } }) {
  const amount = await confirmed(searchParams?.session_id);
  return (
    <main className="mx-auto max-w-[720px] px-5 pb-16 pt-10 sm:px-8 lg:pt-16">
      <section className="st-card relative overflow-hidden px-6 py-14 text-center sm:px-10 sm:py-20">
        {amount !== null && <BurstScene className="pointer-events-none absolute inset-0" />}
        <div className="st-reveal relative">
          <PixelIcon {...HEART} size={56} className="mx-auto" />
          <h1 className="st-px mt-6 text-[4rem] sm:text-[5rem]">{T.title}</h1>
          <p className="mt-5 text-[1.125rem] leading-relaxed">{amount !== null ? T.withAmount.replace("{amount}", euros(amount)) : T.generic}</p>
          {amount !== null && <p className="mt-1 text-[1.0625rem] leading-relaxed text-[var(--st-muted)]">{T.text}</p>}
          <Link href={`${STORIES.base}/soutenir`} className="st-btn mt-9">{T.back}</Link>
        </div>
      </section>
    </main>
  );
}
