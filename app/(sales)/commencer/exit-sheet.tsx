"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight, X } from "lucide-react";

import { requestCommencerLink } from "@/actions/commencer-checkout";
import { OnboardingMascot } from "@/components/onboarding/onboarding-mascot";
import { fx } from "@/components/fx";
import { track } from "@/lib/analytics/track";
import { EXIT_REASONS, type ExitReason } from "@/lib/exit-reasons";
import type { PaywallCurrency } from "@/lib/geo-currency";

import { EMAIL_RE, KojiSays, P, PrimaryButton, fill, rich, type CmLocale, type CmUi } from "./ui";

/**
 * Shown once, when a visitor closes the payment without paying. Koji asks what holds them back,
 * then answers that very point. Every answer is true and leaves a way out: the free first lesson,
 * or the same offer by e-mail. The reason itself is counted: it is what the admin shows under
 * "why they did not pay".
 */
export function ExitSheet({ open, onClose, onPay, onHosted, hostedBusy, email, locale, currency, price, perDay, guarantee, words, ui }: {
  open: boolean; onClose: () => void; /** Back to the payment. */ onPay: () => void; onHosted: () => void; hostedBusy: boolean;
  email?: string; locale: CmLocale; currency: PaywallCurrency; price: string; /** The price spread over a year. */ perDay: string; guarantee: string; /** Words understood in the mini-lesson. */ words: number; ui: CmUi;
}) {
  const reduce = useReducedMotion();
  const E = ui.exit;
  const [reason, setReason] = useState<ExitReason | null>(null);
  const [mail, setMail] = useState(email ?? "");
  const [state, setState] = useState<"idle" | "bad" | "sending" | "sent" | "failed">("idle");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { if (open) track("cm_exit_open"); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeRef.current?.focus(), 60);
    return () => { window.removeEventListener("keydown", onKey); window.clearTimeout(t); };
  }, [open, onClose]);

  const pick = (r: ExitReason) => { fx.select(); track("cm_exit_reason", r); setReason(r); };
  const pay = () => { track("cm_exit_back", reason ?? "none"); onPay(); };
  const later = async (e: FormEvent) => {
    e.preventDefault();
    const to = mail.trim();
    if (!EMAIL_RE.test(to)) { setState("bad"); return; }
    setState("sending");
    const ok = await requestCommencerLink(to, locale, currency).catch(() => false);
    if (ok) track("cm_exit_later", reason ?? "none");
    setState(ok ? "sent" : "failed");
  };

  const answer = reason ? E.answers[reason] : null;
  const vars = { price, day: perDay, guarantee, words };
  const small = "min-h-[2.75rem] w-full text-[0.9375rem] font-semibold underline underline-offset-4 active:opacity-60";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={E.title}>
          <motion.button type="button" aria-label={ui.pay.close} tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default" style={{ background: "rgba(20,18,45,.5)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }} />
          <motion.div className="relative mx-auto w-full max-w-md overflow-y-auto overscroll-contain bg-white px-5 pb-[max(22px,env(safe-area-inset-bottom))] pt-3" style={{ maxHeight: "92dvh", borderRadius: "24px 24px 0 0", boxShadow: "0 -12px 40px -12px rgba(20,18,45,.35)" }}
            initial={reduce ? { opacity: 0 } : { y: "100%" }} animate={reduce ? { opacity: 1 } : { y: 0 }} exit={reduce ? { opacity: 0 } : { y: "100%" }} transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 380, damping: 38 }}>
            <div className="flex justify-end">
              <button ref={closeRef} type="button" onClick={onClose} aria-label={ui.pay.close} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full active:opacity-50" style={{ color: P.soft }}><X size={22} strokeWidth={2.25} /></button>
            </div>
            <div aria-live="polite">
              <KojiSays size={64} mascot={<OnboardingMascot phase="question" replayKey={reason ? 1 : 0} />}>
                <h2 className="font-heading text-[1.125rem] font-bold leading-snug" style={{ color: P.text, textWrap: "balance" as never }}>{rich(answer ? fill(answer.title, vars) : E.title)}</h2>
                {!answer && <p className="mt-1 text-[0.8125rem] leading-snug" style={{ color: P.soft }}>{E.sub}</p>}
              </KojiSays>
            </div>

            {!reason || !answer ? (
              <div className="mt-5 flex flex-col gap-2.5">
                {EXIT_REASONS.map((r) => (
                  <button key={r} type="button" onClick={() => pick(r)} className="flex min-h-[3.25rem] w-full select-none items-center gap-3 px-4 text-left text-[1rem] font-medium active:opacity-70" style={{ borderRadius: 16, color: P.text, boxShadow: `inset 0 0 0 1.5px ${P.border}, 0 2px 0 0 #F0F0F0` }}>
                    <span className="flex-1 py-2.5 leading-snug">{E.reasons[r]}</span><ChevronRight size={18} strokeWidth={2.25} style={{ color: "#B9B9C6" }} aria-hidden />
                  </button>
                ))}
              </div>
            ) : (
              <motion.div key={reason} className="mt-5" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.28, ease: "easeOut" }}>
                <div className="space-y-2.5 text-[1rem] leading-normal" style={{ color: P.soft, textWrap: "pretty" as never }}>
                  {answer.text.map((line) => fill(line, vars).trim()).filter((line) => line && !(words === 0 && /(^|\D)0 /.test(line))).map((line) => <p key={line}>{rich(line)}</p>)}
                </div>

                {reason === "later" ? (
                  state === "sent" ? (
                    <p className="mt-5 rounded-2xl px-4 py-3.5 text-[0.9375rem] font-semibold leading-snug" style={{ background: "#F1FBF3", color: "#15803D" }} role="status">{E.sent}</p>
                  ) : (
                    <form onSubmit={later} noValidate className="mt-5">
                      <label htmlFor="cm-later" className="text-[0.875rem] font-semibold" style={{ color: P.text }}>{E.emailLabel}</label>
                      <input id="cm-later" type="email" inputMode="email" autoComplete="email" value={mail} onChange={(e) => { setMail(e.target.value); setState("idle"); }} aria-invalid={state === "bad"} className="mt-1.5 h-[3.25rem] w-full rounded-2xl px-4 text-[1rem] outline-none focus-visible:ring-2 focus-visible:ring-[#6967FB]" style={{ color: P.text, boxShadow: `inset 0 0 0 1.5px ${state === "bad" ? P.danger : "#D4D4D4"}` }} />
                      {state === "bad" && <p className="mt-1.5 text-[0.8125rem]" style={{ color: "#B42323" }} role="alert">{ui.invalidEmail}</p>}
                      {state === "failed" && <p className="mt-1.5 text-[0.8125rem]" style={{ color: "#B42323" }} role="alert">{E.sendFailed}</p>}
                      <div className="mt-3"><PrimaryButton type="submit" busy={state === "sending"}>{E.emailCta}</PrimaryButton></div>
                    </form>
                  )
                ) : (
                  <div className="mt-5">
                    {reason === "bug"
                      ? <PrimaryButton onClick={() => { track("cm_exit_back", reason); onHosted(); }} busy={hostedBusy}>{hostedBusy ? ui.redirect : ui.pay.hostedCta}</PrimaryButton>
                      : <PrimaryButton onClick={pay}>{fill(E.pay, vars)}</PrimaryButton>}
                  </div>
                )}

                <div className="mt-2 text-center">
                  {reason === "later" && state === "sent"
                    ? <button type="button" onClick={onClose} className={small} style={{ color: P.soft }}>{ui.pay.close}</button>
                    : reason === "bug"
                      ? <button type="button" onClick={pay} className={small} style={{ color: P.soft }}>{ui.pay.retry}</button>
                      : <a href={`/auth/signup?lang=${locale}`} onClick={() => track("cm_exit_free", reason)} className={`${small} flex items-center justify-center`} style={{ color: P.soft }}>{E.free}</a>}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
