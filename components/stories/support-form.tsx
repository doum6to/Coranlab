"use client";

import { useState } from "react";

import { createSupportCheckout } from "@/actions/stories-support";
import { STORIES, STORIES_COPY, euros } from "@/lib/stories/config";

import { LOCK, PixelIcon } from "./pixel-icon";

const T = STORIES_COPY.form;

/** Amount picker and payment button of the support page. The payment itself happens on Stripe. */
export function SupportForm() {
  const [preset, setPreset] = useState<number | null>(STORIES.defaultAmount);
  const [custom, setCustom] = useState("");
  const [showName, setShowName] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const typed = parseFloat(custom.replace(",", "."));
  const amount = preset ?? (Number.isFinite(typed) ? Math.round(typed * 100) / 100 : NaN);
  const valid = Number.isFinite(amount) && amount >= STORIES.minEuros && amount <= STORIES.maxEuros;
  const invalidText = T.invalid.replace("{min}", String(STORIES.minEuros)).replace("{max}", STORIES.maxEuros.toLocaleString("fr-FR"));

  const pay = async () => {
    if (busy) return;
    if (!valid) { setError(invalidText); return; }
    setBusy(true);
    setError(null);
    try {
      const res = await createSupportCheckout({ amountEuros: amount, name, showName });
      if ("url" in res) { window.location.href = res.url; return; }
      setError(res.error === "amount" ? invalidText : T.error);
    } catch {
      setError(T.error);
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-3" role="group" aria-label={T.eyebrow}>
        {STORIES.amounts.map((a) => (
          <button key={a} type="button" aria-pressed={preset === a} onClick={() => { setPreset(a); setCustom(""); setError(null); }} className="st-tile st-px">
            {a}&nbsp;€
          </button>
        ))}
      </div>

      <label className={`st-field mt-4 ${preset === null && custom ? "st-field-on" : ""}`}>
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

      <button type="button" onClick={pay} disabled={busy} className="st-btn mt-6 w-full">
        {busy ? T.paying : valid ? `${T.pay} ${euros(Math.round(amount * 100))}` : STORIES_COPY.hero.cta}
      </button>
      {error && <p className="mt-3 text-[0.875rem] font-semibold text-[#FF9C8A]" role="alert">{error}</p>}

      <p className="mt-5 flex items-start gap-2 text-[0.8125rem] leading-relaxed text-[var(--st-muted)]">
        <PixelIcon {...LOCK} size={14} className="mt-[3px] shrink-0" />
        <span>{T.secure} {T.notDeductible}</span>
      </p>
    </div>
  );
}
