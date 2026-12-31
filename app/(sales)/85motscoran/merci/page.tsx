import type { Metadata } from "next";
import { Suspense } from "react";

import { isAppGiftActive } from "@/lib/app-gift";
import { KojiHead } from "../koji-head";
import s from "../page.module.css";
import { TrackPurchase } from "./track-purchase";

export const dynamic = "force-static";
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Ton guide est commandé | Quranlab",
  description: "Ton guide arrive par mail.",
  robots: { index: false, follow: false },
};

export default function MerciPage() {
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
      <KojiHead />
    </main>
  );
}
