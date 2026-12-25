import type { Metadata } from "next";
import Link from "next/link";

import { ManageMonthly, RequestLink } from "@/components/stories/manage-monthly";
import { STORIES, STORIES_COPY, euros } from "@/lib/stories/config";
import { getMonthlySupport, verifyMonthly } from "@/lib/stories/monthly";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gérer mon soutien mensuel" };

const T = STORIES_COPY.manage;

/**
 * Where a monthly support is stopped. Reached by the signed link of the confirmation e-mail;
 * without a valid link the page only offers to send that link to the address of the payment.
 */
export default async function ManagePage({ searchParams }: { searchParams?: { s?: string; k?: string } }) {
  const hasLink = !!(searchParams?.s || searchParams?.k);
  const valid = verifyMonthly(searchParams?.s, searchParams?.k);
  const support = valid ? await getMonthlySupport(searchParams!.s as string) : null;
  const date = support?.nextAt ? new Date(support.nextAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }) : null;

  return (
    <main className="mx-auto max-w-[640px] px-5 pb-16 pt-10 sm:px-8 lg:pt-16">
      <section className="st-card px-6 py-10 sm:px-10">
        <h1 className="st-px text-[2.5rem] sm:text-[2.75rem]">{T.title}</h1>
        {support ? (
          support.active ? (
            <>
              <p className="mt-5 text-[1.125rem] leading-relaxed">{T.current.replace("{amount}", euros(support.amountCents))}</p>
              {date && <p className="mt-1 text-[1rem] text-[var(--st-muted)]">{T.next.replace("{date}", date)}</p>}
              <ManageMonthly subscriptionId={support.id} signature={searchParams!.k as string} />
            </>
          ) : (
            <p className="mt-5 text-[1.0625rem] leading-relaxed">{T.alreadyStopped}</p>
          )
        ) : (
          <>
            {hasLink && <p className="mt-5 text-[1rem] font-semibold text-[#FF9C8A]" role="alert">{T.invalid}</p>}
            <p className="mt-5 text-[1.0625rem] leading-relaxed text-[#DCD3EE]">{T.askLead}</p>
            <RequestLink />
          </>
        )}
        <p className="mt-8 border-t-4 border-[#262052] pt-6 text-[0.9375rem]">
          <Link href={`${STORIES.base}/soutenir`} className="inline-flex min-h-[44px] items-center text-[var(--st-muted)] underline decoration-[#3A3272] decoration-2 underline-offset-4 hover:text-[var(--st-cream)]">{T.back}</Link>
        </p>
      </section>
    </main>
  );
}
