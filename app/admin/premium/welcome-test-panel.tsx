"use client";

import { useEffect, useState } from "react";

import { getWelcomeTestState, setWelcomeMode, type WelcomeSideStats, type WelcomeTestState } from "@/actions/welcome-test";
import { chanceBAbove, rateStat, revenueStat } from "@/lib/ab-stats";

const nb = (n: number, digits = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
const pct = (n: number, base: number) => (base > 0 ? `${nb((n / base) * 100, 1)} %` : "–");

/** One sentence on what the figures allow to say: who leads, and how sure that is. */
function verdict(what: string, chanceB: number, ready: boolean, wait: string): string {
  if (!ready) return `${what} : ${wait}`;
  const lead = chanceB >= 0.5 ? { name: "l'accueil direct", c: chanceB } : { name: "l'accueil Koji", c: 1 - chanceB };
  const sure = Math.min(99, Math.floor(lead.c * 100));
  return lead.c >= 0.95 ? `${what} : ${lead.name} fait mieux, avec ${sure} % de certitude.` : `${what} : ${lead.name} est devant, mais avec ${sure} % de certitude seulement (on conclut à partir de 95 %).`;
}

/** Test of the first screen of the onboarding: Koji's welcome against the first word straight away. */
export function WelcomeTestPanel() {
  const [state, setState] = useState<WelcomeTestState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const take = (s: WelcomeTestState | { error: string }) => { if ("error" in s) setError(s.error); else { setError(null); setState(s); } };
  useEffect(() => { void getWelcomeTestState().then(take); }, []);
  const choose = async (mode: "test" | "A" | "B") => { setBusy(true); try { take(await setWelcomeMode(mode)); } catch { setError("L'enregistrement a échoué."); } setBusy(false); };

  if (!state) return <div className="max-w-3xl rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500">{error ?? "Lecture du test d'accueil…"}</div>;
  const { test, results: { A, B } } = state;
  const rows: { name: string; look: string; side: WelcomeSideStats }[] = [
    { name: "A · accueil Koji", look: "/commencer?accueil=koji", side: A },
    { name: "B · accueil direct", look: "/commencer?accueil=direct", side: B },
  ];
  const modes: { id: "test" | "A" | "B"; label: string }[] = [{ id: "test", label: "Moitié-moitié" }, { id: "A", label: "Koji pour tous" }, { id: "B", label: "Direct pour tous" }];

  return (
    <div className="max-w-3xl rounded-2xl border border-neutral-200 bg-white p-6">
      <h2 className="text-lg font-bold text-neutral-900">Test de l&apos;écran d&apos;accueil</h2>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        La moitié des visiteurs voit l&apos;accueil avec Koji, l&apos;autre arrive directement sur un mot de la prière à deviner. Le reste du parcours est le même. Compté depuis le {new Date(test.startedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Accueil montré aux visiteurs">
        {modes.map((m) => (
          <button key={m.id} type="button" disabled={busy || test.mode === m.id} aria-pressed={test.mode === m.id} onClick={() => choose(m.id)} className={`h-11 rounded-xl px-4 text-sm font-bold ${test.mode === m.id ? "bg-neutral-900 text-white" : "border border-neutral-300 text-neutral-900 disabled:opacity-50"}`}>{m.label}</button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm font-semibold text-red-600" role="alert">{error}</p>}

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm tabular-nums">
          <thead className="text-xs text-neutral-500">
            <tr>{["Accueil", "Visiteurs", "Premier geste", "Paywall", "Paiement ouvert", "Ventes", "Revenu"].map((h, i) => <th key={h} className={`py-2 font-semibold ${i ? "text-right" : ""} ${i < 6 ? "pr-3" : ""}`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(({ name, look, side: s }) => (
              <tr key={name} className="border-t border-neutral-100 text-neutral-600">
                <td className="py-2 pr-3 font-semibold text-neutral-900">{name} <a href={look} target="_blank" rel="noreferrer" className="ml-1 font-normal text-[#6967FB] underline underline-offset-2">voir</a></td>
                <td className="py-2 pr-3 text-right">{nb(s.visitors)}</td>
                <td className="py-2 pr-3 text-right">{nb(s.taps)} <span className="text-neutral-400">({pct(s.taps, s.visitors)})</span></td>
                <td className="py-2 pr-3 text-right font-bold text-neutral-900">{nb(s.paywall)} <span className="font-normal text-neutral-400">({pct(s.paywall, s.visitors)})</span></td>
                <td className="py-2 pr-3 text-right">{nb(s.checkout)}</td>
                <td className="py-2 pr-3 text-right">{nb(s.purchases)}</td>
                <td className="py-2 text-right">{nb(s.revenue, 2)} €</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 space-y-1 text-sm leading-relaxed text-neutral-700">
        <p>{verdict("Arriver au paywall", chanceBAbove(rateStat(A.paywall, A.visitors), rateStat(B.paywall, B.visitors)), A.visitors >= 200 && B.visitors >= 200, "attends 200 visiteurs de chaque côté.")}</p>
        <p>{verdict("Revenu par visiteur", chanceBAbove(revenueStat(A.purchases, A.revenue, A.visitors), revenueStat(B.purchases, B.revenue, B.visitors)), A.purchases + B.purchases >= 20, "attends une vingtaine de ventes au total.")}</p>
      </div>
    </div>
  );
}
