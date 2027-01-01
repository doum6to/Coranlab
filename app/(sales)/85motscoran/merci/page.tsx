import type { Metadata } from "next";
import { Suspense } from "react";

import { isAppGiftActive } from "@/lib/app-gift";
import { guideOfferState } from "@/lib/guide-upsell";
import { KojiHead } from "../koji-head";
import s from "../page.module.css";
import { BookOffer } from "./book-offer";
import { TrackPurchase } from "./track-purchase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ton guide est commandé | Quranlab",
  description: "Ton guide arrive par mail.",
  robots: { index: false, follow: false },
};

type Params = { session_id?: string | string[]; paid?: string | string[] };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export default function MerciPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className={`${s.page} ${s.thanks}`}>
      <Suspense fallback={null}>
        <TrackPurchase />
      </Suspense>
      <div className={s.in}>
        <h1>Ton guide arrive par mail.</h1>
        <p>
          Ça prend quelques minutes. Si tu ne le vois pas, regarde dans tes
          spams, sinon écris-moi à{" "}
          <a href="mailto:contact@quranlab.app">contact@quranlab.app</a>.
        </p>
        {isAppGiftActive() && (
          <p>
            Dans le même mail, il y a le bouton pour activer ton accès à vie à
            l&apos;app.
          </p>
        )}
      </div>
      {/* The confirmation shows at once; the offer follows when Stripe has answered. */}
      <Suspense fallback={null}>
        <AfterPurchase guideSession={one(searchParams.session_id)} paidSession={one(searchParams.paid)} />
      </Suspense>
    </main>
  );
}

async function AfterPurchase({ guideSession, paidSession }: { guideSession?: string; paidSession?: string }) {
  const res = await guideOfferState(guideSession, paidSession);
  if (res.state === "offer" && guideSession) {
    return <BookOffer offer={res.offer} guideSession={guideSession}><KojiHead /></BookOffer>;
  }
  return (
    <>
      {res.state === "bought" && (
        <div className={s.added}>
          <div className={s.in}>
            <h2>Le livre des du&apos;as est à toi.</h2>
            <p>
              Il t&apos;attend dans l&apos;app, dans la Boutique, onglet «&nbsp;Ma
              bibliothèque&nbsp;». Connecte-toi avec l&apos;adresse mail de ton achat.
            </p>
          </div>
        </div>
      )}
      <KojiHead />
    </>
  );
}
