import { sql } from "drizzle-orm";

import db from "@/db/drizzle";
import { getBooksContent } from "@/lib/books-content";

type Row = { id: string; name: string; view: number; accept: number; decline: number; sold: number; euros: number; shopSold: number; shopEuros: number };

const num = (v: unknown) => Number(v) || 0;
const euros = (v: number) => `${v.toLocaleString("fr-FR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
const share = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)} %` : "—");

/** What the offers of the thank-you page bring, and the same products sold elsewhere on the site. */
export async function OffersPanel() {
  let rows: Row[] = [];
  let failed = false;
  try {
    const [{ books }, ui, sales] = await Promise.all([
      getBooksContent(),
      db.execute(sql`
        SELECT event, COUNT(DISTINCT session_id)::int AS n FROM analytics_event
        WHERE (event LIKE 'upsell\\_view\\_%' OR event LIKE 'upsell\\_accept\\_%' OR event LIKE 'upsell\\_decline\\_%') AND created_at > now() - interval '30 days'
        GROUP BY 1`),
      db.execute(sql`
        SELECT meta::json->>'item' AS item, CASE meta::json->>'offer' WHEN 'commencer_upsell' THEN 'commencer' WHEN 'guide_85_upsell' THEN 'guide' ELSE 'shop' END AS source, COUNT(*)::int AS n, SUM((meta::json->>'amount')::numeric) AS total
        FROM analytics_event WHERE event = 'addon_purchase' AND created_at > now() - interval '30 days'
        GROUP BY 1, 2`),
    ]);
    const list = (r: unknown) => ((r as { rows?: Record<string, unknown>[] }).rows ?? []);
    const seen = new Map(list(ui).map((r) => [String(r.event), num(r.n)]));
    const sold = (id: string, source: "commencer" | "guide" | "shop") => list(sales).find((r) => r.item === id && r.source === source);
    const products = [{ id: "arabic_course", name: "Cours « Lire l'arabe »" }, ...books.filter((b) => !b.includedWithPremium).map((b) => ({ id: `book_${b.slug}`, name: b.title }))];
    rows = products.map(({ id, name }) => ({
      id, name,
      view: seen.get(`upsell_view_${id}`) ?? 0, accept: seen.get(`upsell_accept_${id}`) ?? 0, decline: seen.get(`upsell_decline_${id}`) ?? 0,
      sold: num(sold(id, "commencer")?.n), euros: num(sold(id, "commencer")?.total), shopSold: num(sold(id, "shop")?.n), shopEuros: num(sold(id, "shop")?.total),
    }));
    // The du'as book offered after the 85% guide, at its own price (lib/guide-upsell.ts).
    rows.push({
      id: "guide_dous", name: "Livre des du'as, après le guide 85 %",
      view: seen.get("upsell_view_guide_dous") ?? 0, accept: seen.get("upsell_accept_guide_dous") ?? 0, decline: seen.get("upsell_decline_guide_dous") ?? 0,
      sold: num(sold("book_dous", "guide")?.n), euros: num(sold("book_dous", "guide")?.total), shopSold: 0, shopEuros: 0,
    });
  } catch (e) {
    console.error("[admin] offers panel failed:", e);
    failed = true;
  }
  const sum = (k: "sold" | "euros" | "shopSold" | "shopEuros") => rows.reduce((a, r) => a + r[k], 0);

  return (
    <section>
      <h2 className="text-lg font-bold text-neutral-900">Offres après l&apos;achat</h2>
      <p className="mt-1 text-sm text-neutral-600">Le cours et les livres proposés juste après l&apos;accès à vie ou le guide 85 % (site français). 30 derniers jours, comptés depuis le 31 décembre 2026.</p>
      {failed ? <p className="mt-3 text-sm text-red-600">Chiffres indisponibles pour le moment.</p> : (
        <>
          <p className="mt-3 text-sm text-neutral-900"><b>{euros(sum("euros"))}</b> en plus après l&apos;achat ({sum("sold")} vente{sum("sold") > 1 ? "s" : ""}). Ailleurs sur le site : {euros(sum("shopEuros"))} ({sum("shopSold")} vente{sum("shopSold") > 1 ? "s" : ""}).</p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm tabular-nums">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                <tr><th className="px-3 py-2">Offre</th><th className="px-3 py-2 text-right">Vue par</th><th className="px-3 py-2 text-right">Paiement ouvert</th><th className="px-3 py-2 text-right">Refus</th><th className="px-3 py-2 text-right">Ventes</th><th className="px-3 py-2 text-right">Euros</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-neutral-100">
                    <td className="px-3 py-2 text-neutral-900">{r.name}</td>
                    <td className="px-3 py-2 text-right">{r.view}</td>
                    <td className="px-3 py-2 text-right">{r.accept}</td>
                    <td className="px-3 py-2 text-right">{r.decline}</td>
                    <td className="px-3 py-2 text-right font-semibold">{r.sold} <span className="font-normal text-neutral-400">({share(r.sold, r.view)})</span></td>
                    <td className="px-3 py-2 text-right">{euros(r.euros)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
