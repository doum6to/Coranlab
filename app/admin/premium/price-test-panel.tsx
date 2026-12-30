"use client";

import { useEffect, useState } from "react";

import { getPriceTestState, updatePriceTest, type PriceSide, type PriceTestState } from "@/actions/price-test";

const euro = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const pct = (n: number, base: number) => (base > 0 ? `${((n / base) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %` : "–");

/** How likely it is that B really earns more per visitor than A, from 0 to 1 (normal approximation). */
function chanceThatBWins(a: PriceSide, b: PriceSide): number {
  const stat = (s: PriceSide) => {
    const rate = s.purchases / s.views;
    const basket = s.purchases > 0 ? s.revenue / s.purchases : 0;
    return { mean: rate * basket, variance: (rate * (1 - rate) * basket * basket) / s.views };
  };
  const [x, y] = [stat(a), stat(b)];
  const z = (y.mean - x.mean) / Math.sqrt(x.variance + y.variance || 1);
  // Zelen and Severo's approximation of the normal distribution.
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - tail : tail;
}

/**
 * Price test of the onboarding paywall: half of the visitors see the usual price, half the
 * price set here, for the same one-time access. The figure that decides is the revenue per
 * visitor who saw the paywall, not the number of sales.
 */
export function PriceTestPanel() {
  const [state, setState] = useState<PriceTestState | null>(null);
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const take = (s: PriceTestState | { error: string }) => {
    if ("error" in s) { setError(s.error); return; }
    setError(null);
    setState(s);
    setPrice(String(s.test.amountCents / 100).replace(".", ","));
  };
  useEffect(() => { void getPriceTestState().then(take); }, []);

  const save = async (enabled: boolean) => {
    setBusy(true);
    take(await updatePriceTest({ enabled, amountCents: Math.round(parseFloat(price.replace(",", ".")) * 100) }));
    setBusy(false);
  };

  if (!state) return <div className="max-w-3xl rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500">{error ?? "Lecture du test de prix…"}</div>;
  const { test, baseCents, results } = state;
  const rows: { name: string; price: number; side: PriceSide }[] = results ? [
    { name: "A · prix habituel", price: baseCents / 100, side: results.A },
    { name: "B · prix testé", price: test.amountCents / 100, side: results.B },
  ] : [];
  const perVisitor = (s: PriceSide) => (s.views > 0 ? s.revenue / s.views : 0);
  const enough = !!results && results.A.views >= 100 && results.B.views >= 100 && results.A.purchases + results.B.purchases >= 20;
  const chanceB = enough && results ? chanceThatBWins(results.A, results.B) : 0.5;
  const lead = chanceB >= 0.5 ? { name: "B", chance: chanceB } : { name: "A", chance: 1 - chanceB };

  return (
    <div className="max-w-3xl rounded-2xl border border-neutral-200 bg-white p-6">
      <h2 className="text-lg font-bold text-neutral-900">Test de prix du paywall</h2>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        La moitié des visiteurs voit le prix habituel ({euro(baseCents / 100)} €), l&apos;autre moitié le prix testé, pour le même accès à vie en paiement unique. Un visiteur garde toujours le même prix.
        Ce qui tranche est le <strong>revenu par visiteur du paywall</strong>, pas le nombre de ventes.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="block text-xs font-semibold text-neutral-600">Prix testé (B), en euros</span>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="mt-1 h-11 w-28 rounded-xl border border-neutral-300 px-3 text-base tabular-nums text-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-[#6967FB]" />
        </label>
        {test.enabled ? (
          <>
            <button type="button" onClick={() => save(true)} disabled={busy} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-bold text-neutral-900 disabled:opacity-50">Changer le prix testé</button>
            <button type="button" onClick={() => save(false)} disabled={busy} className="h-11 rounded-xl bg-neutral-900 px-5 text-sm font-bold text-white disabled:opacity-50">Arrêter le test</button>
          </>
        ) : (
          <button type="button" onClick={() => save(true)} disabled={busy} className="h-11 rounded-xl bg-[#6967FB] px-5 text-sm font-bold text-white disabled:opacity-50">Lancer le test</button>
        )}
      </div>
      <p className={`mt-3 text-sm font-semibold ${test.enabled ? "text-emerald-700" : "text-neutral-600"}`}>
        {test.enabled ? `Test en cours depuis le ${new Date(test.startedAt ?? Date.now()).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.` : "Test arrêté : tout le monde voit le prix habituel."}
        {test.enabled && <span className="font-normal text-neutral-600"> Changer le prix testé remet les compteurs à zéro.</span>}
      </p>
      {error && <p className="mt-2 text-sm font-semibold text-red-600" role="alert">{error}</p>}

      {results && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm tabular-nums">
            <thead className="text-xs text-neutral-500">
              <tr><th className="py-2 pr-3 font-semibold">Côté</th><th className="py-2 pr-3 text-right font-semibold">Prix</th><th className="py-2 pr-3 text-right font-semibold">Ont vu le paywall</th><th className="py-2 pr-3 text-right font-semibold">Ont cliqué</th><th className="py-2 pr-3 text-right font-semibold">Ventes</th><th className="py-2 pr-3 text-right font-semibold">Revenu</th><th className="py-2 text-right font-semibold">Revenu par visiteur</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-neutral-100">
                  <td className="py-2 pr-3 font-semibold text-neutral-900">{r.name}</td>
                  <td className="py-2 pr-3 text-right">{euro(r.price)} €</td>
                  <td className="py-2 pr-3 text-right">{r.side.views}</td>
                  <td className="py-2 pr-3 text-right text-neutral-600">{r.side.clicks} <span className="text-neutral-400">({pct(r.side.clicks, r.side.views)})</span></td>
                  <td className="py-2 pr-3 text-right text-neutral-600">{r.side.purchases} <span className="text-neutral-400">({pct(r.side.purchases, r.side.views)})</span></td>
                  <td className="py-2 pr-3 text-right">{euro(r.side.revenue)} €</td>
                  <td className="py-2 text-right font-bold text-neutral-900">{euro(Math.round(perVisitor(r.side) * 100) / 100)} €</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs leading-relaxed text-neutral-500">
            {enough
              ? lead.chance >= 0.95
                ? `L'écart est net : ${lead.name} rapporte plus par visiteur, avec ${Math.min(99, Math.floor(lead.chance * 100))} % de certitude. C'est le côté à garder.`
                : `L'écart n'est pas net : ${lead.name} est devant, mais avec ${Math.floor(lead.chance * 100)} % de certitude seulement (on conclut à partir de 95 %). Il peut encore s'inverser.`
              : "Pas encore assez de données pour conclure : attends au moins 100 visiteurs du paywall de chaque côté et une vingtaine de ventes au total. Avant, un écart peut n'être que du hasard."}
            {" "}Les ventes payées dans une autre devise sont comptées au même montant.
          </p>
        </div>
      )}
    </div>
  );
}
