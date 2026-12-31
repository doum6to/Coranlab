"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, GraduationCap } from "lucide-react";

import { createUpsellCheckout, createUpsellEmbeddedCheckout } from "@/actions/commencer-upsell";
import { BookCover } from "@/app/(main)/boutique/book-cover";
import { ttqTrack } from "@/lib/analytics/tiktok";
import { track } from "@/lib/analytics/track";
import type { CmUpsell } from "@/lib/commencer-shared";
import type { Book } from "@/lib/books-shared";
import { ShinyButton } from "@/components/ui/shiny-button";
import { CM_UI } from "@/lib/commencer-ui";

import { PaySheet } from "../pay-sheet";
import { P, fill as fillVars } from "../ui";

const PURPLE = "#6967FB";
/** Onboarding answers persisted by /commencer (localStorage). */
export const CM_ANSWERS_KEY = "cm_answers";
const SEEN_KEY = "cm_upsell_seen";

function rich(text: string) {
  return text.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/(\d) (h|€)/g, "$1\u00a0$2").split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((t, i) =>
    t.startsWith("**") ? <span key={i} style={{ color: PURPLE }}>{t.slice(2, -2)}</span> : <span key={i}>{t}</span>,
  );
}

type Item =
  | { kind: "arabic"; id: "arabic" }
  | { kind: "book"; id: string; book: Book };

/**
 * Post-purchase upsell sequence on /commencer/merci, one offer at a time:
 *  1. "Lire l'arabe en 7h" — ONLY for people who answered that they can't
 *     read Arabic yet (alphabet = "no") in the questionnaire;
 *  2. the ebooks sold separately (not included with Premium).
 * Accepting opens the payment over the page; coming back with ?upsell=done&item=…
 * moves to the next offer. Declined/bought items are remembered per session.
 * Views, answers and sales are shown in the admin (offers-panel.tsx).
 */
export function UpsellFlow({
  upsell, books, sessionId, result, accountCta,
}: {
  upsell: CmUpsell;
  books: Book[];
  sessionId: string;
  result: { state: "done" | "skip"; item: string } | null;
  accountCta: string;
}) {
  const [answers, setAnswers] = useState<Record<string, string[]> | null>(null);
  const [seen, setSeen] = useState<Record<string, "done" | "skip">>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let a: Record<string, string[]> = {};
    let s: Record<string, "done" | "skip"> = {};
    try { a = JSON.parse(localStorage.getItem(CM_ANSWERS_KEY) || "{}"); } catch { /* none */ }
    try { s = JSON.parse(sessionStorage.getItem(SEEN_KEY) || "{}"); } catch { /* none */ }
    if (result) {
      s = { ...s, [result.item]: result.state };
      try { sessionStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch { /* ignore */ }
    }
    setAnswers(a);
    setSeen(s);
    setReady(true);
  }, [result]);

  const items = useMemo<Item[]>(() => {
    const list: Item[] = [];
    const alphabet = answers?.alphabet?.[0];
    // Reading course: only when the learner said they can't read Arabic yet.
    if (upsell.enabled && alphabet === "no") list.push({ kind: "arabic", id: "arabic" });
    for (const b of books) if (!b.includedWithPremium) list.push({ kind: "book", id: b.slug, book: b });
    return list;
  }, [answers, books, upsell.enabled]);

  const mark = (id: string, state: "done" | "skip") => {
    const next = { ...seen, [id]: state };
    setSeen(next);
    try { sessionStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  // One main button at a time: the account comes first again once there is no offer left.
  const account = (quiet: boolean) => (
    <a href="/auth/signup?lang=fr" className="mt-6 w-full max-w-xs shrink-0">
      {quiet
        ? <span className="flex min-h-[3.25rem] w-full items-center justify-center rounded-2xl text-[1rem] font-bold active:opacity-70" style={{ color: P.text, boxShadow: "inset 0 0 0 1.5px #D4D4D4" }}>{accountCta}</span>
        : <ShinyButton className="text-base">{accountCta}</ShinyButton>}
    </a>
  );
  if (!ready) return account(true);

  const bought = items.filter((i) => seen[i.id] === "done");
  const current = items.find((i) => !seen[i.id]);

  return (
    <>
    <div className="mt-6 flex w-full max-w-md shrink-0 flex-col items-center gap-3 empty:hidden">
      {bought.map((i) => (
        <div key={i.id} className="w-full shrink-0 rounded-2xl border-2 p-4 text-left" style={{ borderColor: "#22C55E", background: "#F0FDF4" }}>
          <p className="flex items-center gap-2 text-[14.5px] font-bold text-[#166534]">
            <Check className="h-4 w-4" /> {i.kind === "arabic" ? upsell.doneTitle : `« ${i.book.title} » ${upsell.bookDoneSuffix}`}
          </p>
          <p className="mt-1 text-[13px] text-[#166534]/80">{i.kind === "arabic" ? upsell.doneText : upsell.bookDoneText}</p>
        </div>
      ))}
      {current && (
        current.kind === "arabic"
          ? <ArabicOffer upsell={upsell} sessionId={sessionId} onDecline={() => mark("arabic", "skip")} />
          : <BookOffer key={current.id} upsell={upsell} book={current.book} sessionId={sessionId} onDecline={() => mark(current.id, "skip")} />
      )}
    </div>
    {account(!!current)}
    </>
  );
}

/** One offer: what it is, its price, and the payment that opens over the page. */
function Offer({ item, trackId, badge, visual, title, text, bullets, priceCents, price, compare, cta, decline, note, product, sessionId, onDecline }: {
  item: string; trackId: string; badge: string; visual: ReactNode; title: string; text: string; bullets: string[]; priceCents: number; price: string; compare: string;
  cta: string; decline: string; note: string; product: string; sessionId: string; onDecline: () => void;
}) {
  const ui = CM_UI.fr;
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { track(`upsell_view_${trackId}`); }, [trackId]);

  const createSession = useCallback(() => createUpsellEmbeddedCheckout(item, sessionId), [item, sessionId]);
  const close = useCallback(() => setSheet(false), []);
  const accept = () => {
    setErr(null);
    track(`upsell_accept_${trackId}`);
    ttqTrack("InitiateCheckout", { content_category: "upsell", content_id: trackId, currency: "EUR", value: priceCents / 100 });
    setSheet(true);
  };
  const hosted = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await createUpsellCheckout(item, sessionId);
      if ("url" in res && res.url) { window.location.href = res.url; return; }
      setErr(("error" in res && res.error) || ui.error);
    } catch { setErr(ui.error); }
    setBusy(false);
    setSheet(false);
  };

  return (
    <section className="w-full shrink-0 rounded-3xl bg-white p-5 text-left" style={{ boxShadow: "inset 0 0 0 1.5px #DCDBFF, 0 18px 40px -26px rgba(105,103,251,.55)" }}>
      <p className="text-[0.8125rem] font-semibold" style={{ color: PURPLE }}>{badge}</p>
      <div className="mt-3 flex items-start gap-4">
        {visual}
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-[1.25rem] font-bold leading-tight" style={{ color: P.text, letterSpacing: "-0.01em", textWrap: "balance" as never }}>{rich(title)}</h2>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2" style={{ fontVariantNumeric: "tabular-nums" }}>
            <span className="font-heading text-[1.625rem] font-extrabold leading-none" style={{ color: P.text }}>{price}</span>
            {compare && <span className="text-[0.9375rem] line-through" style={{ color: P.muted }}>{compare}</span>}
          </p>
        </div>
      </div>
      <p className="mt-4 text-[0.9375rem] leading-relaxed" style={{ color: P.soft, textWrap: "pretty" as never }}>{text}</p>
      <ul className="mt-3 space-y-2">
        {bullets.map((b) => <li key={b} className="flex gap-2 text-[0.9375rem] leading-snug" style={{ color: P.text }}><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: PURPLE }} strokeWidth={3} aria-hidden />{b}</li>)}
      </ul>
      {err && <p className="mt-3 text-center text-[0.8125rem]" style={{ color: "#B42323" }} role="alert">{err}</p>}
      <button type="button" onClick={accept} className="mt-5 min-h-[3.25rem] w-full rounded-2xl px-4 py-3 text-[1rem] font-bold leading-tight text-white transition active:translate-y-[2px]" style={{ background: PURPLE, boxShadow: "0 4px 0 0 #4a48d4" }}>{rich(cta)}</button>
      <button type="button" onClick={() => { track(`upsell_decline_${trackId}`); onDecline(); }} className="mt-2.5 min-h-[2.75rem] w-full text-[0.9375rem] font-semibold active:opacity-60" style={{ color: P.soft }}>{decline}</button>
      {note && <p className="text-center text-[0.75rem]" style={{ color: P.muted }}>{note}</p>}
      <PaySheet open={sheet} onClose={close} onHosted={hosted} hostedBusy={busy} locale="fr" currency="EUR" ui={ui} title={ui.pay.sheetTitle} summary={fillVars(ui.pay.sheetSummary, { product, price })} createSession={createSession} events="upsell_pay" />
    </section>
  );
}

function ArabicOffer({ upsell, sessionId, onDecline }: { upsell: CmUpsell; sessionId: string; onDecline: () => void }) {
  return (
    <Offer item="arabic" trackId="arabic_course" sessionId={sessionId} onDecline={onDecline} badge={upsell.badge} title={upsell.title} text={upsell.text} bullets={upsell.bullets}
      visual={<span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: "#EFEFFF", color: PURPLE }} aria-hidden><GraduationCap className="h-7 w-7" /></span>}
      priceCents={upsell.amountCents} price={upsell.priceLabel} compare={upsell.compareLabel} cta={upsell.cta} decline={upsell.decline} note={upsell.note} product="Cours « Lire l'arabe »" />
  );
}

function BookOffer({ upsell, book, sessionId, onDecline }: { upsell: CmUpsell; book: Book; sessionId: string; onDecline: () => void }) {
  const fill = (s: string) => fillVars(s, { title: book.title, price: book.priceLabel });
  return (
    <Offer item={book.slug} trackId={`book_${book.slug}`} sessionId={sessionId} onDecline={onDecline} badge={upsell.bookBadge} title={fill(upsell.bookTitle)} text={book.description} bullets={book.bullets}
      visual={<div className="aspect-[3/4] w-[104px] shrink-0 overflow-hidden rounded-xl shadow-[0_10px_24px_-14px_rgba(0,0,0,.5)]"><BookCover book={book} small /></div>}
      priceCents={book.amountCents} price={book.priceLabel} compare={book.compareLabel} cta={fill(upsell.bookCta)} decline={upsell.bookDecline} note={upsell.bookNote} product={book.title} />
  );
}
