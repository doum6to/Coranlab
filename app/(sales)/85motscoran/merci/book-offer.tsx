"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { createGuideUpsellEmbedded, createGuideUpsellHosted } from "@/actions/guide-upsell";
import { ttqTrack } from "@/lib/analytics/tiktok";
import { track } from "@/lib/analytics/track";
import { CM_UI } from "@/lib/commencer-ui";
import type { GuideOffer } from "@/lib/guide-upsell";

import s from "../page.module.css";

// Stripe's form only loads once the buyer asks for it.
const PaySheet = dynamic(() => import("../../commencer/pay-sheet").then((m) => m.PaySheet), { ssr: false });

const ID = "guide_dous";
const DECLINED_KEY = "guide_dous_declined";

/** The du'as book, offered once the guide is paid. `children` is the page without it. */
export function BookOffer({ offer, guideSession, children }: { offer: GuideOffer; guideSession: string; children: ReactNode }) {
  const [declined, setDeclined] = useState(false);
  const [asked, setAsked] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let no = false;
    try { no = sessionStorage.getItem(DECLINED_KEY) === guideSession; } catch { /* storage blocked */ }
    if (no) setDeclined(true);
    else track(`upsell_view_${ID}`);
  }, [guideSession]);

  const createSession = useCallback(() => createGuideUpsellEmbedded(guideSession), [guideSession]);
  const close = useCallback(() => setOpen(false), []);

  function accept() {
    setError(false);
    track(`upsell_accept_${ID}`);
    ttqTrack("InitiateCheckout", { content_category: "upsell", content_id: "book_dous", currency: "EUR", value: offer.amountCents / 100 });
    setAsked(true);
    setOpen(true);
  }
  function decline() {
    track(`upsell_decline_${ID}`);
    try { sessionStorage.setItem(DECLINED_KEY, guideSession); } catch { /* storage blocked */ }
    setDeclined(true);
    window.scrollTo({ top: 0 });
  }
  async function hosted() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await createGuideUpsellHosted(guideSession);
      if ("url" in res && res.url) { window.location.href = res.url; return; }
    } catch { /* same message for every failure */ }
    setError(true);
    setBusy(false);
    setOpen(false);
  }

  if (declined) return <>{children}</>;

  const ui = CM_UI.fr;
  return (
    <section className={s.upsell} aria-labelledby="livre-duas">
      <div className={s.in}>
        <h2 id="livre-duas">Ajoute le livre des du&apos;as à ta commande.</h2>
        <div className={s.book}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/85mots/livre-duas.jpg" alt="Couverture du livre des du'as" width={360} height={509} />
          <div>
            <p>
              Une centaine de du&apos;as du Coran. Pour chacune, tu sais qui l&apos;a
              dite, dans quelle situation, et quand la faire.
            </p>
            <div className={s.price}>{offer.priceLabel}</div>
            {offer.shopLabel && <p className={s.shop}>au lieu de {offer.shopLabel} dans la Boutique</p>}
          </div>
        </div>
        <figure className={s.dua}>
          <figcaption>Un extrait du livre</figcaption>
          <div className={s.duaAr} lang="ar" dir="rtl">رَّبِّ زِدْنِى عِلْمًا</div>
          <div className={s.duaPh}>rabbi zidnî ʿilmâ</div>
          <div className={s.duaFr}>Mon Seigneur, accrois mon savoir&nbsp;!</div>
          <div className={s.duaWhen}>Sourate Taha, verset 114. À faire quand tu étudies.</div>
        </figure>
        {error && <p className={s.error} role="alert">Le paiement n&apos;a pas pu s&apos;ouvrir. Réessaie dans un instant.</p>}
        <button type="button" className={s.btn} onClick={accept}>J&apos;ajoute le livre</button>
        <button type="button" className={s.no} onClick={decline}>Non merci, juste le guide</button>
        <p className={s.small}>Paiement unique. Tu lis le livre dans l&apos;app Quranlab, à vie.</p>
      </div>
      {asked && createPortal(
        <PaySheet open={open} onClose={close} onHosted={hosted} hostedBusy={busy} locale="fr" currency="EUR" ui={ui} title={ui.pay.sheetTitle} summary={`Le livre des du'as · ${offer.priceLabel}, une seule fois`} createSession={createSession} events="upsell_pay" />,
        document.body,
      )}
    </section>
  );
}
