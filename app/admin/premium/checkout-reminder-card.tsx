"use client";

import { useEffect, useState } from "react";

import { getCheckoutReminderStats, sendCheckoutRemindersNow, sendMissedReminders } from "@/actions/checkout-reminder";
import type { ReminderStats } from "@/lib/checkout-reminder";

const pct = (n: number, base: number) => (base > 0 ? `${((n / base) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %` : "–");

/**
 * Reminder of unfinished payments: a visitor who gave their e-mail, opened the payment and
 * left without paying gets one message the next morning. Shows what it brought back, and why
 * nothing left when nothing did.
 */
export function CheckoutReminderCard() {
  const [stats, setStats] = useState<ReminderStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const take = (s: ReminderStats | { error: string }) => { if ("error" in s) setError(s.error); else { setError(null); setStats(s); } };
  useEffect(() => { void getCheckoutReminderStats().then(take); }, []);

  const sendNow = async () => {
    if (!stats || !window.confirm(`Envoyer maintenant un vrai e-mail de relance à ${Math.min(stats.waiting, 40)} personne(s) ? Celles qui ont déjà payé ou se sont désabonnées sont écartées.`)) return;
    setBusy(true);
    try { take(await sendCheckoutRemindersNow()); } catch { setError("L'envoi n'a pas abouti. Recharge la page pour voir où il en est."); }
    setBusy(false);
  };

  // Goes on by itself until everyone is written to: a batch takes about half a minute.
  const sendMissed = async () => {
    if (!stats || !window.confirm(`Envoyer un vrai e-mail de relance à ${stats.missed} personne(s) qui n'en ont jamais reçu ? Laisse la page ouverte pendant l'envoi (environ ${Math.max(1, Math.ceil(stats.missed / 60))} min).`)) return;
    setBusy(true);
    try {
      let left = stats.missed;
      while (left > 0) {
        const next = await sendMissedReminders();
        take(next);
        if ("error" in next || next.lastRun?.error || next.missed >= left) break;
        left = next.missed;
      }
    } catch { setError("L'envoi s'est interrompu. Recharge la page pour voir où il en est : personne ne reçoit deux fois le message."); }
    setBusy(false);
  };

  const figures: { label: string; value: string; note?: string }[] = stats ? [
    { label: "Relances envoyées", value: String(stats.sent) },
    { label: "Revenus par le lien", value: String(stats.resumed), note: pct(stats.resumed, stats.sent) },
    { label: "Ont payé ensuite", value: String(stats.bought), note: pct(stats.bought, stats.sent) },
  ] : [];

  return (
    <div className="max-w-3xl rounded-2xl border border-neutral-200 bg-white p-6">
      <h2 className="text-lg font-bold text-neutral-900">Relance des paiements non terminés</h2>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        Un visiteur qui a donné son e-mail, ouvert le paiement puis quitté sans payer reçoit un seul message le lendemain matin, avec un lien qui le ramène au paywall au prix qu&apos;il a vu.
        Rien n&apos;est envoyé à ceux qui ont payé entre-temps ou qui se sont désabonnés. Chiffres des 30 derniers jours.
      </p>
      {error && <p className="mt-3 text-sm font-semibold text-red-600" role="alert">{error}</p>}
      {!stats && !error && <p className="mt-3 text-sm text-neutral-500">Lecture…</p>}
      {stats && (
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {figures.map((f) => (
            <div key={f.label} className="rounded-xl bg-neutral-50 p-4">
              <dt className="text-xs font-semibold text-neutral-600">{f.label}</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums text-neutral-900">{f.value}{f.note && <span className="ml-2 text-sm font-semibold text-neutral-500">{f.note}</span>}</dd>
            </div>
          ))}
        </dl>
      )}
      {stats && (
        <div className="mt-4 space-y-1.5 text-sm leading-relaxed text-neutral-700">
          <p className="tabular-nums"><strong>{stats.known}</strong> personne(s) avec e-mail ont ouvert le paiement : {stats.sent} relancée(s), {stats.paid} avaient payé, {stats.optedOut} désabonnée(s), {stats.refused} envoi(s) refusé(s), <strong>{stats.waiting}</strong> en attente{stats.justOpened > 0 ? `, ${stats.justOpened} depuis moins de 3 h` : ""}{stats.missed > 0 ? <>, <strong>{stats.missed}</strong> jamais relancée(s)</> : null}.</p>
          {stats.missed > 0 && <p>Les personnes jamais relancées ont ouvert le paiement il y a plus de 5 jours, avant que l&apos;envoi automatique fonctionne. Il ne leur écrira plus de lui-même.</p>}
          <p>{stats.lastRun
            ? `Dernier passage : ${new Date(stats.lastRun.at).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} (${stats.lastRun.by === "schedule" ? "automatique" : "à la main"}), ${stats.lastRun.sent} envoyée(s).`
            : "Aucun passage enregistré. Le passage automatique a lieu chaque jour vers 10 h : s'il manque toujours demain midi, la tâche planifiée ne tourne pas."}</p>
          {stats.lastRun?.error && <p className="rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-700">Dernière erreur : {stats.lastRun.error}</p>}
          {stats.waiting > 0 && <button type="button" onClick={sendNow} disabled={busy} className="!mt-3 h-11 rounded-xl bg-neutral-900 px-5 text-sm font-bold text-white disabled:opacity-50">{busy ? "Envoi…" : `Envoyer les relances en attente (${Math.min(stats.waiting, 40)})`}</button>}
          {stats.missed > 0 && <button type="button" onClick={sendMissed} disabled={busy} className="!mt-3 h-11 rounded-xl border border-neutral-300 bg-white px-5 text-sm font-bold text-neutral-900 disabled:opacity-50">{busy ? `Envoi… reste ${stats.missed}` : `Relancer les ${stats.missed} personnes oubliées`}</button>}
        </div>
      )}
    </div>
  );
}
