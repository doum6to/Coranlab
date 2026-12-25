import type { Metadata } from "next";
import Link from "next/link";

import { BurstScene, TrioScene } from "@/components/stories/scene-views";
import { STORIES, STORIES_COPY, euros } from "@/lib/stories/config";
import { recordDonation } from "@/lib/stories/donations";
import { manageUrl } from "@/lib/stories/monthly";
import { stripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Merci" };

const T = STORIES_COPY.thanks;

/**
 * Where Stripe sends the supporter back. The payment is read from Stripe (never from the
 * address) and recorded here too, so the counter is right even if the webhook is late; the
 * record is made once whatever arrives first.
 */
async function confirmed(sessionId: string | undefined): Promise<{ amount: number; manage: string | null } | null> {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.productType !== "donation" || session.payment_status !== "paid" || !session.amount_total) return null;
    const subscriptionId = session.mode === "subscription" && typeof session.subscription === "string" ? session.subscription : null;
    await recordDonation({ sessionId: session.id, amountCents: session.amount_total, currency: session.currency ?? "eur", displayName: session.metadata.display_name ?? null, subscriptionId });
    return { amount: session.amount_total, manage: subscriptionId ? manageUrl(subscriptionId) : null };
  } catch (e) {
    console.error("[stories] thank-you check failed:", (e as Error)?.message || e);
    return null;
  }
}

export default async function ThanksPage({ searchParams }: { searchParams?: { session_id?: string } }) {
  const paid = await confirmed(searchParams?.session_id);
  const amount = paid?.amount ?? null;
  const monthly = !!paid?.manage;
  return (
    <main className="mx-auto max-w-[600px] px-5 pb-16 pt-10 sm:px-8 lg:pt-16">
      <section className="st-card relative overflow-hidden text-center">
        <TrioScene />
        {amount !== null && <BurstScene className="pointer-events-none absolute inset-x-0 top-0 aspect-square" />}
        <div className="st-reveal relative px-6 pb-12 pt-9 sm:px-10">
          <h1 className="st-px text-[4.5rem] sm:text-[5.5rem]">{T.title}</h1>
          <p className="mt-5 text-[1.125rem] leading-relaxed">{amount !== null ? (monthly ? T.withAmountMonthly : T.withAmount).replace("{amount}", euros(amount)) : T.generic}</p>
          {amount !== null && <p className="mt-1 text-[1.0625rem] leading-relaxed text-[var(--st-muted)]">{monthly ? T.textMonthly : T.text}</p>}
          <Link href={`${STORIES.base}/soutenir`} className="st-btn mt-9">{T.back}</Link>
          {paid?.manage && (
            <p className="mt-6 text-[0.9375rem]">
              <a href={paid.manage} className="st-link inline-flex min-h-[44px] items-center">{T.manage}</a>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
