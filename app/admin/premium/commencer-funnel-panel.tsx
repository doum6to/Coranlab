import { sql } from "drizzle-orm";

import db from "@/db/drizzle";
import { EXIT_REASONS } from "@/lib/exit-reasons";

type Row = { path: string; meta: string; d7: number; d30: number };

/**
 * Until this day, the tracking request of a visitor who was not signed in was sent to the
 * login page and lost: only signed-in browsers were counted. Nothing before it is usable, so
 * the funnel starts here (or 30 days ago, once that is later).
 */
const TRACKING_FIXED = "2026-12-13";
const SINCE = sql`GREATEST(now() - interval '30 days', ${TRACKING_FIXED}::timestamp)`;
const fixedRecently = () => Date.now() - new Date(TRACKING_FIXED + "T00:00:00Z").getTime() < 30 * 86_400_000;
/** What happens once the payment is open, by kind of browser. Recorded since 30 December 2026. */
type PayRow = { browser: string; opened: number; shown: number; failed: number; hosted: number };
const BROWSERS: Record<string, string> = { tiktok: "Dans TikTok", instagram: "Dans Instagram ou Facebook", other: "Autre navigateur" };
/** What visitors answer when they close the payment, and what they do after Koji's reply. */
type ExitRow = { reason: string; said: number; back: number; later: number; free: number };
const REASONS: Record<string, string> = { free: "Je pensais que c'était gratuit", price: "C'est trop cher pour moi", doubt: "Je ne suis pas sûr que ça marche", trust: "Je n'ose pas payer ici", bug: "Le paiement n'a pas marché", later: "Pas maintenant" };
/** Unique visitors at the four moments of the onboarding. */
/** The steps come in another order on the direct welcome (lib/welcome-test.ts): it has its own table. */
const DIRECT = sql.raw("' · accueil direct'");
type Stage = { started: number; paywall: number; checkout: number; buy: number };

const LABELS: Record<string, string> = {
  splash: "Écran d'ouverture",
  welcome: "Accueil Koji",
  chart: "Graphique de progression",
  time: "Temps par jour",
  social: "Avis",
  loader: "Création du plan",
  plan: "Plan personnalisé",
  email: "Email",
  lesson: "Leçon interactive",
  paywall: "Paywall",
  q_why: "Question : pourquoi",
  q_pain: "Question : ce que ça change",
  q_gender: "Question : homme / femme",
  q_level: "Question : niveau",
  q_alphabet: "Question : lire l'arabe",
  q_blockers: "Question : freins",
  q_when: "Question : quand pratiquer",
};

/**
 * Step-by-step funnel for /commencer (FR), /start (EN) and /empezar (ES): unique visitors who
 * reached each step, share of the first step, and the drop from the previous
 * one. Lets the owner see exactly where people quit before the paywall.
 */
export async function CommencerFunnelPanel() {
  let rows: Row[] = [];
  let extra: Record<string, { checkout7: number; checkout30: number; buy7: number; buy30: number }> = {};
  let error: string | null = null;
  let summary: { d7: Stage; d30: Stage } | null = null;
  let days: (Stage & { day: string })[] = [];
  let pay: PayRow[] = [];
  let exits: ExitRow[] = [];
  let asked = 0;

  try {
    // One line per step, wherever it sat: a step moved in the admin keeps its visitors together,
    // and is listed at its latest position.
    const res: any = await db.execute(sql`
      SELECT path || CASE WHEN split_part(meta, '|', 3) = 'B' THEN ${DIRECT} ELSE '' END AS path,
        (array_agg(split_part(meta, '|', 1) ORDER BY created_at DESC))[1] || '|' || split_part(meta, '|', 2) AS meta,
        COUNT(DISTINCT session_id) FILTER (WHERE created_at > now() - interval '7 days')::int AS d7,
        COUNT(DISTINCT session_id)::int AS d30
      FROM analytics_event
      WHERE event = 'cm_step' AND created_at > ${SINCE} AND meta LIKE '%|%'
        AND split_part(meta, '|', 2) <> 'splash' -- the opening screen no longer exists
      GROUP BY 1, split_part(meta, '|', 2);
    `);
    rows = ((res?.rows ?? res ?? []) as any[]).map((r) => ({ path: r.path || "?", meta: r.meta, d7: Number(r.d7) || 0, d30: Number(r.d30) || 0 }));

    const ex: any = await db.execute(sql`
      WITH direct AS (SELECT DISTINCT session_id FROM analytics_event WHERE event = 'cm_step' AND created_at > ${SINCE} AND split_part(meta, '|', 3) = 'B')
      SELECT path || CASE WHEN session_id IN (SELECT session_id FROM direct WHERE session_id IS NOT NULL) OR (event = 'purchase' AND meta LIKE '%"welcome":"B"%') THEN ${DIRECT} ELSE '' END AS path,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_checkout_start' AND created_at > now() - interval '7 days')::int AS checkout7,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_checkout_start')::int AS checkout30,
        COUNT(*) FILTER (WHERE event = 'purchase' AND created_at > now() - interval '7 days')::int AS buy7,
        COUNT(*) FILTER (WHERE event = 'purchase')::int AS buy30
      FROM analytics_event
      WHERE event IN ('cm_checkout_start', 'purchase') AND path IN ('/commencer', '/start', '/empezar')
        AND created_at > ${SINCE}
      GROUP BY 1;
    `);
    for (const r of (ex?.rows ?? ex ?? []) as any[]) {
      extra[r.path] = { checkout7: Number(r.checkout7) || 0, checkout30: Number(r.checkout30) || 0, buy7: Number(r.buy7) || 0, buy30: Number(r.buy30) || 0 };
    }
    // The four moments that answer "do visitors go through, and do they buy": all onboarding
    // pages together (all languages), as unique visitors, over 7 and 30 days and per day.
    const sum: any = await db.execute(sql`
      SELECT
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_step' AND created_at > now() - interval '7 days')::int AS started7,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_step')::int AS started30,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_step' AND split_part(meta, '|', 2) = 'paywall' AND created_at > now() - interval '7 days')::int AS paywall7,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_step' AND split_part(meta, '|', 2) = 'paywall')::int AS paywall30,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_checkout_start' AND created_at > now() - interval '7 days')::int AS checkout7,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_checkout_start')::int AS checkout30,
        COUNT(*) FILTER (WHERE event = 'purchase' AND created_at > now() - interval '7 days')::int AS buy7,
        COUNT(*) FILTER (WHERE event = 'purchase')::int AS buy30
      FROM analytics_event
      WHERE event IN ('cm_step', 'cm_checkout_start', 'purchase') AND (path LIKE '%/commencer' OR path IN ('/start', '/empezar'))
        AND created_at > ${SINCE};
    `);
    const s0 = ((sum?.rows ?? sum ?? []) as any[])[0] ?? {};
    const num = (v: unknown) => Number(v) || 0;
    summary = {
      d7: { started: num(s0.started7), paywall: num(s0.paywall7), checkout: num(s0.checkout7), buy: num(s0.buy7) },
      d30: { started: num(s0.started30), paywall: num(s0.paywall30), checkout: num(s0.checkout30), buy: num(s0.buy30) },
    };
    const perDay: any = await db.execute(sql`
      SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_step')::int AS started,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_step' AND split_part(meta, '|', 2) = 'paywall')::int AS paywall,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_checkout_start')::int AS checkout,
        COUNT(*) FILTER (WHERE event = 'purchase')::int AS buy
      FROM analytics_event
      WHERE event IN ('cm_step', 'cm_checkout_start', 'purchase') AND (path LIKE '%/commencer' OR path IN ('/start', '/empezar'))
        AND created_at > now() - interval '14 days' AND created_at > ${SINCE}
      GROUP BY 1 ORDER BY 1 DESC;
    `);
    days = ((perDay?.rows ?? perDay ?? []) as any[]).map((r) => ({ day: String(r.day), started: num(r.started), paywall: num(r.paywall), checkout: num(r.checkout), buy: num(r.buy) }));
    const payRes: any = await db.execute(sql`
      SELECT meta AS browser,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_pay_open')::int AS opened,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_pay_shown')::int AS shown,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_pay_failed')::int AS failed,
        COUNT(DISTINCT session_id) FILTER (WHERE event = 'cm_pay_hosted')::int AS hosted
      FROM analytics_event
      WHERE event IN ('cm_pay_open', 'cm_pay_shown', 'cm_pay_failed', 'cm_pay_hosted') AND meta IN ('tiktok', 'instagram', 'other')
        AND created_at > now() - interval '30 days'
      GROUP BY meta ORDER BY 2 DESC;
    `);
    pay = ((payRes?.rows ?? payRes ?? []) as any[]).map((r) => ({ browser: String(r.browser), opened: num(r.opened), shown: num(r.shown), failed: num(r.failed), hosted: num(r.hosted) }));
    const exitRes: any = await db.execute(sql`
      SELECT event, COALESCE(meta, '') AS reason, COUNT(DISTINCT session_id)::int AS n
      FROM analytics_event
      WHERE event IN ('cm_exit_open', 'cm_exit_reason', 'cm_exit_back', 'cm_exit_later', 'cm_exit_free') AND created_at > now() - interval '30 days'
      GROUP BY 1, 2;
    `);
    const exitRows = (exitRes?.rows ?? exitRes ?? []) as any[];
    const count = (event: string, reason?: string) => exitRows.filter((r) => r.event === event && (reason === undefined || r.reason === reason)).reduce((a, r) => a + num(r.n), 0);
    asked = count("cm_exit_open");
    exits = EXIT_REASONS.map((r) => ({ reason: r, said: count("cm_exit_reason", r), back: count("cm_exit_back", r), later: count("cm_exit_later", r), free: count("cm_exit_free", r) })).sort((a, b) => b.said - a.said);
  } catch (e: any) {
    error = e?.message || String(e);
  }

  if (error) return <p className="text-sm text-rose-600">Lecture impossible : {error}</p>;

  const paths = Array.from(new Set(rows.map((r) => r.path))).sort();
  if (paths.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        Aucune donnée pour l&apos;instant. Les étapes sont enregistrées depuis la mise en ligne de ce suivi : reviens après quelques visites sur /commencer, /start ou /empezar.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {summary && <Summary summary={summary} days={days} />}
      <PaySteps rows={pay} />
      <ExitReasons rows={exits} asked={asked} />
      <h3 className="text-sm font-bold text-neutral-900">Étape par étape</h3>
      <p className="!mt-2 text-sm text-neutral-600">
        Visiteurs uniques ayant atteint chaque étape. « Perte » = part de ceux de l&apos;étape précédente qui ne sont pas allés plus loin. Les plus grosses pertes sont les étapes à retravailler en priorité.
      </p>
      {paths.map((path) => (
        <FunnelTable key={path} path={path} rows={rows.filter((r) => r.path === path)} extra={extra[path]} />
      ))}
    </div>
  );
}

/** The answer to "why do they click and not pay", in the visitors' own words. */
function ExitReasons({ rows, asked }: { rows: ExitRow[]; asked: number }) {
  const answers = rows.reduce((a, r) => a + r.said, 0);
  return (
    <div>
      <h3 className="text-sm font-bold text-neutral-900">Pourquoi ils n&apos;ont pas payé</h3>
      <p className="mt-2 text-sm text-neutral-600">Quand un visiteur ferme le paiement, Koji lui demande ce qui le retient, puis lui répond. Question posée à {asked} visiteur(s), {answers} réponse(s).</p>
      {answers > 0 && (
        <div className="mt-2 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[560px] text-left text-sm tabular-nums">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr><th className="px-3 py-2">Réponse</th><th className="px-3 py-2 text-right">Visiteurs</th><th className="px-3 py-2 text-right">Retour au paiement</th><th className="px-3 py-2 text-right">E-mail laissé</th><th className="px-3 py-2 text-right">Leçon gratuite</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.reason} className="border-t border-neutral-100">
                  <td className="px-3 py-2 text-neutral-900">{REASONS[r.reason] ?? r.reason}</td>
                  <td className="px-3 py-2 text-right font-semibold">{r.said} <span className="font-normal text-neutral-400">({share(r.said, answers)})</span></td>
                  <td className="px-3 py-2 text-right">{r.back}</td>
                  <td className="px-3 py-2 text-right">{r.later}</td>
                  <td className="px-3 py-2 text-right">{r.free}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Tells a form that does not appear from a visitor who sees it and gives up. */
function PaySteps({ rows }: { rows: PayRow[] }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-neutral-900">Une fois le paiement ouvert</h3>
      <p className="mt-2 text-sm text-neutral-600">
        Mesuré depuis le 30 décembre. Si « formulaire affiché » est nettement sous 100 %, le paiement ne s&apos;affiche pas chez une partie des visiteurs. S&apos;il est proche de 100 %, ils voient le formulaire et renoncent.
      </p>
      {rows.length === 0 ? <p className="mt-2 text-sm text-neutral-500">Aucune ouverture mesurée pour l&apos;instant.</p> : (
        <div className="mt-2 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[520px] text-left text-sm tabular-nums">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr><th className="px-3 py-2">Navigateur</th><th className="px-3 py-2 text-right">Paiement ouvert</th><th className="px-3 py-2 text-right">Formulaire affiché</th><th className="px-3 py-2 text-right">En erreur</th><th className="px-3 py-2 text-right">Page Stripe</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.browser} className="border-t border-neutral-100">
                  <td className="px-3 py-2 text-neutral-900">{BROWSERS[r.browser] ?? r.browser}</td>
                  <td className="px-3 py-2 text-right">{r.opened}</td>
                  <td className="px-3 py-2 text-right font-semibold">{r.shown} <span className="font-normal text-neutral-400">({share(r.shown, r.opened)})</span></td>
                  <td className={`px-3 py-2 text-right ${r.failed > 0 ? "font-semibold text-rose-600" : "text-neutral-400"}`}>{r.failed}</td>
                  <td className="px-3 py-2 text-right text-neutral-600">{r.hosted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FunnelTable({ path, rows, extra }: { path: string; rows: Row[]; extra?: { checkout7: number; checkout30: number; buy7: number; buy30: number } }) {
  const steps = rows
    .map((r) => {
      const [idx, key] = r.meta.split("|");
      return { idx: Number(idx), key: key || r.meta, d7: r.d7, d30: r.d30 };
    })
    .filter((s) => Number.isFinite(s.idx))
    .sort((a, b) => a.idx - b.idx);
  const all = [
    ...steps.map((s) => ({ label: LABELS[s.key] ?? s.key, d7: s.d7, d30: s.d30 })),
    { label: "Clic sur « Débloquer »", d7: extra?.checkout7 ?? 0, d30: extra?.checkout30 ?? 0 },
    { label: "Achat", d7: extra?.buy7 ?? 0, d30: extra?.buy30 ?? 0 },
  ];
  const first30 = all[0]?.d30 || 0;
  const first7 = all[0]?.d7 || 0;
  const pct = (n: number, base: number) => (base > 0 ? `${Math.round((n / base) * 100)} %` : "—");
  const drop = (n: number, prev: number) => (prev > 0 ? Math.max(0, Math.round((1 - n / prev) * 100)) : 0);

  return (
    <div>
      <h3 className="mb-2 text-sm font-bold text-neutral-900">{path}</h3>
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-3 py-2">Étape</th>
              <th className="px-3 py-2 text-right">30 jours</th>
              <th className="px-3 py-2 text-right">du départ</th>
              <th className="px-3 py-2 text-right">Perte</th>
              <th className="px-3 py-2 text-right">7 jours</th>
              <th className="px-3 py-2 text-right">du départ</th>
            </tr>
          </thead>
          <tbody>
            {all.map((s, i) => {
              const d = i === 0 ? 0 : drop(s.d30, all[i - 1].d30);
              return (
                <tr key={`${s.label}-${i}`} className="border-t border-neutral-100">
                  <td className="px-3 py-2">
                    <div className="font-medium text-neutral-900">{s.label}</div>
                    <div className="mt-1 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-neutral-100">
                      <div className="h-full rounded-full bg-[#6967fb]" style={{ width: first30 > 0 ? `${Math.min(100, (s.d30 / first30) * 100)}%` : "0%" }} />
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{s.d30}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-neutral-500">{pct(s.d30, first30)}</td>
                  <td className={`px-3 py-2 text-right font-semibold tabular-nums ${d >= 30 ? "text-rose-600" : d >= 15 ? "text-amber-600" : "text-neutral-400"}`}>{i === 0 ? "—" : `−${d} %`}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.d7}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-neutral-500">{pct(s.d7, first7)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const share = (n: number, base: number) => (base > 0 ? `${((n / base) * 100).toLocaleString("fr-FR", { maximumFractionDigits: n / base < 0.1 ? 1 : 0 })} %` : "–");
const dayLabel = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * The answer at a glance: how many start the onboarding, how many reach its end (the
 * paywall), how many tap the button, how many pay. Each figure with its share of the one
 * before, so the weak link shows.
 */
function Summary({ summary, days }: { summary: { d7: Stage; d30: Stage }; days: (Stage & { day: string })[] }) {
  const rows: { label: string; hint: string; key: keyof Stage; from?: keyof Stage; fromLabel?: string }[] = [
    { label: "Commencent", hint: "ont ouvert l'onboarding", key: "started" },
    { label: "Arrivent au bout", hint: "ont vu le paywall", key: "paywall", from: "started", fromLabel: "de ceux qui commencent" },
    { label: "Cliquent sur « Débloquer »", hint: "ont ouvert le paiement", key: "checkout", from: "paywall", fromLabel: "de ceux qui voient le paywall" },
    { label: "Paient", hint: "achats confirmés par Stripe", key: "buy", from: "checkout", fromLabel: "de ceux qui ouvrent le paiement" },
  ];
  const d = summary.d30;
  // Where the most people are lost, among the three passages.
  const passages = [
    { name: "pendant l'onboarding, avant le paywall", kept: d.started > 0 ? d.paywall / d.started : 1, base: d.started },
    { name: "devant le paywall, sans cliquer", kept: d.paywall > 0 ? d.checkout / d.paywall : 1, base: d.paywall },
    { name: "dans le paiement, sans aller au bout", kept: d.checkout > 0 ? d.buy / d.checkout : 1, base: d.checkout },
  ].filter((p) => p.base >= 20);
  const worst = passages.sort((a, b) => a.kept - b.kept)[0];

  return (
    <div>
      <h3 className="text-sm font-bold text-neutral-900">En un coup d&apos;œil ({fixedRecently() ? "depuis le 13 décembre" : "30 derniers jours"}, toutes les langues réunies)</h3>
      {fixedRecently() && (
        <p className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
          Jusqu&apos;au 13 décembre, les visiteurs non connectés n&apos;étaient pas enregistrés (seuls les achats l&apos;étaient). Les chiffres repartent donc de cette date : laisse passer une à deux semaines avant de conclure.
        </p>
      )}
      <div className="mt-2 grid gap-3 sm:grid-cols-4">
        {rows.map((r) => (
          <div key={r.key} className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-sm font-semibold text-neutral-900">{r.label}</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums text-neutral-900">{d[r.key].toLocaleString("fr-FR")}</p>
            <p className="mt-1 text-xs text-neutral-500">{r.hint}</p>
            {r.from && <p className="mt-2 text-xs tabular-nums text-neutral-700"><strong>{share(d[r.key], d[r.from])}</strong> {r.fromLabel}</p>}
            <p className="mt-2 text-xs tabular-nums text-neutral-500">7 jours : {summary.d7[r.key].toLocaleString("fr-FR")}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-neutral-700">
        Du début à l&apos;achat : <strong className="tabular-nums">{share(d.buy, d.started)}</strong> des visiteurs paient ({d.buy} sur {d.started.toLocaleString("fr-FR")}).
        {worst && worst.kept < 1 && <> La plus grosse perte se fait <strong>{worst.name}</strong> : {share(1 - worst.kept, 1)} s&apos;arrêtent là.</>}
      </p>

      {days.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[460px] text-left text-sm tabular-nums">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr><th className="px-3 py-2">Jour</th><th className="px-3 py-2 text-right">Commencent</th><th className="px-3 py-2 text-right">Paywall</th><th className="px-3 py-2 text-right">Clic</th><th className="px-3 py-2 text-right">Achats</th></tr>
            </thead>
            <tbody>
              {days.map((x) => (
                <tr key={x.day} className="border-t border-neutral-100">
                  <td className="px-3 py-2 text-neutral-900">{dayLabel(x.day)}</td>
                  <td className="px-3 py-2 text-right">{x.started}</td>
                  <td className="px-3 py-2 text-right text-neutral-600">{x.paywall} <span className="text-neutral-400">({share(x.paywall, x.started)})</span></td>
                  <td className="px-3 py-2 text-right text-neutral-600">{x.checkout}</td>
                  <td className={`px-3 py-2 text-right font-semibold ${x.buy > 0 ? "text-emerald-700" : "text-neutral-400"}`}>{x.buy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs leading-relaxed text-neutral-500">
        Un visiteur est compté une fois par navigateur. Un achat peut tomber un autre jour que la visite, et quelques navigateurs bloquent le suivi : les chiffres du haut de l&apos;entonnoir sont donc un peu en dessous de la réalité, les achats sont exacts.
      </p>
    </div>
  );
}
