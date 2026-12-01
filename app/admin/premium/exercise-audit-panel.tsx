"use client";

import { useState } from "react";

import { auditCourseExercises } from "@/actions/course-additions";
import type { AuditReport } from "@/lib/exercise-audit";

/** What each kind of problem means, in plain words. */
const LABELS: Record<string, string> = {
  "bonne-reponse-pas-unique": "Aucune bonne réponse, ou plusieurs",
  "bonne-reponse-fausse": "La réponse marquée juste est fausse",
  "mauvaise-reponse-juste": "Une réponse marquée fausse est en fait juste",
  "moins-de-deux-choix": "Moins de deux choix proposés",
  "choix-vide": "Un choix sans texte",
  "choix-en-double": "Deux choix identiques",
  "meme-libelle-que-la-bonne-reponse": "Un mauvais choix porte le même texte que le bon",
  "mot-impossible-a-reconstituer": "Mot impossible à reconstituer avec les lettres données",
  "mot-d-une-lettre": "Mot d'une seule lettre à reconstituer",
  "lettre-vide": "Une lettre vide parmi les lettres proposées",
  "lettre-qui-n-en-est-pas-une": "Un signe qui n'est pas une lettre parmi les lettres proposées",
  "niveau-vide": "Niveau sans aucun exercice",
  "vrai-faux-incomplet": "Vrai/faux sans ses deux boutons",
  "vrai-faux-inverse": "Vrai/faux dont la bonne réponse est inversée",
  "deux-paires-meme-sens": "Deux paires à relier ont le même sens",
  "deux-paires-meme-libelle": "Deux paires à relier portent le même texte",
  "deux-paires-meme-mot": "Le même mot arabe figure dans deux paires",
  "paires-confondues": "Deux paires partagent le même numéro",
  "paire-incomplete": "Une paire sans mot ou sans sens",
  "paire-fausse": "Une paire associe un mot à un mauvais sens",
  "pas-assez-de-paires": "Pas assez de paires",
  "paire-fausse-en-fait-juste": "« Trouve l'erreur » : la paire à trouver est juste",
  "paire-juste-en-fait-fausse": "« Trouve l'erreur » : une paire présentée comme juste est fausse",
  "contraire-faux": "Le contraire attendu n'en est pas un",
  "deux-contraires": "Deux choix sont des contraires valables",
  "mot-absent": "Exercice sans mot arabe",
  "sens-absent": "Exercice sans sens",
  "mot-ou-sens-absent": "Exercice sans mot ou sans sens",
  "consigne-vide": "Consigne vide",
  "type-inconnu": "Type d'exercice inconnu",
  "voix-absente": "Mot sans enregistrement de voix",
  "consigne-non-traduite": "Consigne restée en français",
  "sens-non-traduit": "Sens resté en français",
};
const nameOf = (code: string) => {
  const [base, lang] = code.split(" (");
  return (LABELS[base] ?? base) + (lang ? ` (${lang.replace(")", "") === "en" ? "anglais" : "espagnol"})` : "");
};

/** Runs the check of every exercise on the live course and shows what it finds. */
export function ExerciseAuditPanel() {
  const [report, setReport] = useState<AuditReport | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    const out = await auditCourseExercises();
    if ("error" in out) setError(out.error);
    else setReport(out);
    setRunning(false);
  };

  return (
    <div className="mt-6 max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6">
      <h2 className="text-lg font-bold text-neutral-900">Contrôle des exercices</h2>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        Vérifie chaque exercice du cours tel qu&apos;un apprenant le reçoit, dans les trois langues : une seule bonne réponse, aucun mauvais choix
        qui soit en fait juste, un mot toujours reconstituable, des paires distinctes. Lecture seule, rien n&apos;est modifié.
      </p>
      <button type="button" onClick={run} disabled={running} className="mt-4 rounded-xl bg-neutral-900 px-5 py-3 text-sm font-bold text-white transition disabled:opacity-50">
        {running ? "Contrôle en cours…" : report ? "Relancer le contrôle" : "Vérifier tous les exercices"}
      </button>
      {error && <p className="mt-4 text-sm font-semibold text-red-600" role="alert">{error}</p>}

      {report && (
        <div className="mt-5">
          <p className="text-sm tabular-nums text-neutral-700">
            <strong>{report.challenges}</strong> exercices vérifiés dans <strong>{report.lessons}</strong> niveaux.
          </p>
          <p className={`mt-1 text-sm font-semibold ${report.serious === 0 ? "text-emerald-700" : "text-red-600"}`}>
            {report.serious === 0 ? "Aucun exercice bloquant ou trompeur." : `${report.serious} problème${report.serious > 1 ? "s" : ""} qui bloque${report.serious > 1 ? "nt" : ""} ou trompe${report.serious > 1 ? "nt" : ""} l'apprenant.`}
            {report.minor > 0 && <span className="font-normal text-neutral-600"> {report.minor} remarque{report.minor > 1 ? "s" : ""} sans gravité.</span>}
          </p>
          {report.byCode.length > 0 && (
            <ul className="mt-4 flex flex-col gap-3">
              {report.byCode.map((g) => (
                <li key={g.code} className="rounded-xl bg-neutral-50 p-3">
                  <p className="text-sm font-semibold text-neutral-900">
                    <span className={`mr-2 inline-block h-2 w-2 rounded-full ${g.serious ? "bg-red-500" : "bg-neutral-400"}`} aria-hidden />
                    {nameOf(g.code)} <span className="font-normal tabular-nums text-neutral-500">× {g.count}</span>
                  </p>
                  <ul className="mt-1.5 list-disc pl-5 text-xs leading-relaxed text-neutral-600">
                    {g.examples.map((e) => <li key={e}><bdi>{e}</bdi></li>)}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
