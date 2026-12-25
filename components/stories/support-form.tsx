"use client";

import { useState } from "react";

import { createSupportCheckout } from "@/actions/stories-support";
import { STORIES, STORIES_COPY, euros } from "@/lib/stories/config";

import { LOCK, PixelIcon } from "./pixel-icon";
import { SamiReacts } from "./scene-views";

const T = STORIES_COPY.form;

/** Amount picker and payment button of the support page. The payment itself happens on Stripe. */
export function SupportForm() {
  const [preset, setPreset] = useState<number | null>(STORIES.defaultAmount);
  const [custom, setCustom] = useState("");
  const [showName, setShowName] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<"once" | "monthly" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const typed = parseFloat(custom.replace(",", "."));
  const amount = preset ?? (Number.isFinite(typed) ? Math.round(typed * 100) / 100 : NaN);
  const inRange = (max: number) => Number.isFinite(amount) && amount >= STORIES.minEuros && amount <= max;
  const valid = inRange(STORIES.maxEuros);
  const validMonthly = inRange(STORIES.maxMonthlyEuros);
  const invalidText = (monthly: boolean) =>
    (monthly ? T.invalidMonthly : T.invalid).replace("{min}", String(STORIES.minEuros)).replace("{max}", (monthly ? STORIES.maxMonthlyEuros : STORIES.maxEuros).toLocaleString("fr-FR"));
  const label = valid ? euros(Math.round(amount * 100)) : "";

  const pay = async (monthly: boolean) => {
    if (busy) return;
    if (!(monthly ? validMonthly : valid)) { setError(invalidText(monthly)); return; }
    setBusy(monthly ? "monthly" : "once");
    setError(null);
    try {
      const res = await createSupportCheckout({ amountEuros: amount, name, showName, monthly });
      if ("url" in res) { window.location.href = res.url; return; }
      setError(res.error === "amount" ? invalidText(monthly) : T.error);
    } catch {
      setError(T.error);
    }
    setBusy(null);
  };

  return (
    <div>
      <div className="flex items-end justify-between gap-2">
        <h2 id="st-form" className="st-px pb-7 text-[2.25rem]">{T.title}</h2>
        <SamiReacts amount={valid ? amount : 0} className="-mr-3 -mt-4" />
      </div>
      <div className="relative grid grid-cols-3 gap-4" role="group" aria-label={T.title}>
        {STORIES.amounts.map((a) => (
          <button key={a} type="button" aria-pressed={preset === a} onClick={() => { setPreset(a); setCustom(""); setError(null); }} className="st-tile st-px">
            {a}&nbsp;€
          </button>
        ))}
      </div>

      <label className={`st-field mt-5 ${preset === null && custom ? "st-field-on" : ""}`}>
        <span className="sr-only">{T.custom}</span>
        <input inputMode="decimal" value={custom} placeholder={T.custom} autoComplete="off" enterKeyHint="done"
          onChange={(e) => { setCustom(e.target.value.replace(/[^\d.,]/g, "").slice(0, 8)); setPreset(null); setError(null); }}
          onFocus={() => { if (custom) setPreset(null); }} />
        <span className="st-px text-[1.75rem]" aria-hidden>€</span>
      </label>

      <label className="mt-5 flex min-h-[44px] cursor-pointer items-center gap-3 text-[0.9375rem]">
        <input type="checkbox" className="st-check" checked={showName} onChange={(e) => setShowName(e.target.checked)} />
        <span>{T.showName}</span>
      </label>
      {showName && (
        <label className="st-field mt-2">
          <span className="sr-only">{T.namePlaceholder}</span>
          <input value={name} maxLength={24} placeholder={T.namePlaceholder} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
        </label>
      )}

      {/* Two ways to pay the same amount: once (the main button), or every month. */}
      <button type="button" onClick={() => pay(false)} disabled={busy !== null} className="st-btn mt-6 w-full">
        {busy === "once" ? T.paying : valid ? `${T.pay} ${label}` : STORIES_COPY.hero.cta}
      </button>
      <button type="button" onClick={() => pay(true)} disabled={busy !== null} className="st-btn st-btn-dark mt-5 w-full">
        {busy === "monthly" ? T.paying : valid ? `${T.pay} ${label} ${T.perMonth}` : T.monthlyFallback}
      </button>
      {error && <p className="mt-3 text-[0.875rem] font-semibold text-[#A32B40]" role="alert">{error}</p>}

      <p className="mt-5 flex items-start gap-2 text-[0.8125rem] leading-relaxed text-[var(--st-muted)]">
        <PixelIcon {...LOCK} size={14} className="mt-[3px] shrink-0" />
        <span>{T.secure} {T.monthlyNote} {T.notDeductible}</span>
      </p>
    </div>
  );
}
