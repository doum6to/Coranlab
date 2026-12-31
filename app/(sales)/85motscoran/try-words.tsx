"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

import s from "./page.module.css";

const KojiCanvas = dynamic(() => import("./koji-canvas"), { ssr: false });

const WORDS = [
  { ar: "ذَٰلِكَ", ph: "dhâlika", fr: "ce", say: "Dhâlika, c'est « ce » ou « celui-là »." },
  { ar: "الْكِتَابُ", ph: "al-kitâb", fr: "le Livre", say: "Kitâb, tu le connais sûrement déjà, c'est le livre." },
  { ar: "لَا", ph: "lâ", fr: "pas", say: "Lâ, c'est « pas »." },
  { ar: "رَيْبَ", ph: "rayb", fr: "doute", say: "Rayb, c'est le doute." },
  { ar: "فِيهِ", ph: "fîhi", fr: "dedans", say: "Fî, c'est « dans ». Fîhi, « dedans »." },
];

export function TryWords() {
  const [seen, setSeen] = useState<number[]>([]);
  const [nods, setNods] = useState(0);
  const [line, setLine] = useState(
    "Prends le début d'Al\u2011Baqara. Touche les mots\u00a0!"
  );
  const done = seen.length === WORDS.length;

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(
      () => setLine("« Ce Livre, il n'y a aucun doute dedans. »"),
      1500
    );
    return () => clearTimeout(t);
  }, [done]);

  function touch(i: number) {
    setSeen((prev) => (prev.includes(i) ? prev : [...prev, i]));
    setLine(WORDS[i].say);
    setNods((n) => n + 1);
  }

  return (
    <section aria-label="Essaie avec un verset">
      <div className={s.gauge}>
        <i style={{ width: `${(seen.length / WORDS.length) * 100}%` }} />
      </div>
      <div className={s.talk}>
        <div className={s.koji}>
          <KojiCanvas nods={nods} />
        </div>
        <h2 aria-live="polite">{line}</h2>
      </div>
      <ul className={s.words}>
        {WORDS.map((w, i) => (
          <li key={w.ph}>
            <button type="button" aria-pressed={seen.includes(i)} onClick={() => touch(i)}>
              <span className={s.ar} lang="ar">{w.ar}</span>
              <span className={s.ph}>{w.ph}</span>
              <span className={s.fr}>{w.fr}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
