"use client";

import { useEffect, useState } from "react";

import { getTikTokStatus, sendTikTokTestEvent } from "@/actions/tiktok-test";

const PIXEL = "D8I0EF3C77UA4F3IM190";

/**
 * Where the site's sales go on TikTok, and a way to prove the connection works: a test
 * purchase sent from the server, which TikTok shows at once in its "Test events" screen.
 */
export function TikTokPanel() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void getTikTokStatus().then((s) => setConfigured("error" in s ? null : s.configured));
  }, []);

  const send = async () => {
    setBusy(true);
    setResult(null);
    const out = await sendTikTokTestEvent(code);
    setResult("error" in out ? { ok: false, text: out.error } : { ok: out.sent, text: out.detail });
    setBusy(false);
  };

  return (
    <div className="max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6">
      <h2 className="text-lg font-bold text-neutral-900">Suivi des ventes sur TikTok</h2>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        Les ventes du site sont envoyées au <strong>pixel web</strong> <code className="rounded bg-neutral-100 px-1 py-0.5 text-[0.8125rem]">{PIXEL}</code>, de deux façons : par le navigateur de
        l&apos;acheteur (page de remerciement) et par le serveur (au moment où Stripe confirme le paiement). Le jeu de données « application » de TikTok ne reçoit rien : l&apos;app iPhone ne contient
        aucun traceur.
      </p>

      <h3 className="mt-5 text-sm font-bold text-neutral-900">Envoi par le serveur</h3>
      {configured === null ? (
        <p className="mt-1 text-sm text-neutral-500">Lecture de l&apos;état…</p>
      ) : configured ? (
        <p className="mt-1 text-sm font-semibold text-emerald-700">Configuré : le serveur a ce qu&apos;il faut pour envoyer les ventes.</p>
      ) : (
        <div className="mt-1 rounded-lg bg-red-50 px-3 py-2 text-sm leading-relaxed text-red-800">
          <strong>Non configuré.</strong> Aucune vente n&apos;est envoyée par le serveur. Dans TikTok : Events Manager, le pixel web, Paramètres, « Events API », « Générer un jeton d&apos;accès ». Puis dans
          Vercel, variables d&apos;environnement : <code>TIKTOK_PIXEL_ID</code> = {PIXEL} et <code>TIKTOK_ACCESS_TOKEN</code> = le jeton, et redéploie.
        </div>
      )}

      <h3 className="mt-5 text-sm font-bold text-neutral-900">Tester la connexion</h3>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        Dans TikTok, ouvre le pixel web, onglet « Test events » (Événements de test), et copie le code affiché. Colle-le ici : un achat de test part du serveur et doit apparaître chez TikTok en
        quelques secondes. Il n&apos;est pas compté comme une vente.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="TEST12345" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
          className="h-11 w-48 rounded-xl border border-neutral-300 px-3 text-base text-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-[#6967FB]" aria-label="Code de test TikTok" />
        <button type="button" onClick={send} disabled={busy || !code.trim()} className="h-11 rounded-xl bg-neutral-900 px-5 text-sm font-bold text-white transition disabled:opacity-50">
          {busy ? "Envoi…" : "Envoyer un achat de test"}
        </button>
      </div>
      {result && <p className={`mt-3 text-sm font-semibold ${result.ok ? "text-emerald-700" : "text-red-600"}`} role="status">{result.ok ? "Envoyé : " : "Échec : "}{result.text}</p>}
    </div>
  );
}
