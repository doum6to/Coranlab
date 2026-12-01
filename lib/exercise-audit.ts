import { challengeOptions, challenges } from "@/db/schema";
import { splitArabicLetters } from "@/lib/arabic-letters";
import { normalizeChallenge } from "@/lib/challenge-normalize";
import { meaningsOf, sameMeaning } from "@/lib/challenge-repair";
import { isOpposite } from "@/lib/opposites";
import { LOCALES, type Locale } from "@/lib/i18n/locales";
import { hasWordAudio } from "@/lib/word-audio";

/**
 * Checks an exercise exactly as a learner gets it (after the repairs and the translation of
 * the lesson page) and says everything that would make it unfair or impossible: no right
 * answer, two right answers, a wrong answer that is in fact right, a word that cannot be
 * rebuilt from its letters, two pairs that look the same, a text left in French in another
 * language. Run on the whole course by the admin panel and by the tests.
 */
export type RawChallenge = typeof challenges.$inferSelect & { challengeOptions: (typeof challengeOptions.$inferSelect)[] };
export type Issue = { code: string; detail: string; locale?: Locale; /** Blocks or misleads the learner (the rest is cosmetic). */ serious: boolean };

const CHOICE = new Set(["QCM", "DRAG_DROP", "FLASH_RECALL", "CONFIDENCE_BET"]);
const KNOWN = new Set(["FLASHCARD", "QCM", "VRAI_FAUX", "MATCHING", "ANAGRAM", "QCM_INVERSE", "DRAG_DROP", "FLASH_RECALL", "CONFIDENCE_BET", "OPPOSITE", "SPOT_THE_ERROR"]);
const low = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim().toLowerCase();
const isMeaning = (arabic: string | null | undefined, label: string | null | undefined) => meaningsOf(arabic).some((m) => sameMeaning(m, label));
const multiset = (list: string[]) => [...list].sort().join("\u0001");

/** The checks that depend on meaning: done on the French, the language the course is written in. */
function checkMeaning(c: ReturnType<typeof normalizeChallenge>): Issue[] {
  const out: Issue[] = [];
  const bad = (code: string, detail: string) => out.push({ code, detail, serious: true });
  const opts = c.challengeOptions ?? [];
  const label = (o: (typeof opts)[number]) => o.frenchText ?? o.text;
  const right = opts.filter((o) => o.correct);

  if (!KNOWN.has(c.type)) bad("type-inconnu", c.type);
  if (!c.question?.trim()) bad("consigne-vide", "");

  if (CHOICE.has(c.type) || c.type === "OPPOSITE") {
    if (!c.arabicWord) bad("mot-absent", "");
    if (opts.length < 2) bad("moins-de-deux-choix", String(opts.length));
    if (right.length !== 1) bad("bonne-reponse-pas-unique", `${right.length} bonne(s) réponse(s)`);
    if (opts.some((o) => !label(o)?.trim())) bad("choix-vide", "");
    if (c.type === "OPPOSITE") {
      if (!c.frenchTranslation) bad("sens-absent", "");
      if (right[0] && !isOpposite(c.frenchTranslation ?? "", label(right[0]))) bad("contraire-faux", `${c.frenchTranslation} ≠ contraire de ${label(right[0])}`);
      for (const o of opts) if (!o.correct && isOpposite(c.frenchTranslation ?? "", label(o))) bad("deux-contraires", label(o));
    } else {
      if (right[0] && meaningsOf(c.arabicWord).length && !isMeaning(c.arabicWord, label(right[0]))) bad("bonne-reponse-fausse", `${c.arabicWord} ≠ ${label(right[0])}`);
      for (const o of opts) if (!o.correct && (isMeaning(c.arabicWord, label(o)) || sameMeaning(label(o), right[0] ? label(right[0]) : null))) bad("mauvaise-reponse-juste", `${c.arabicWord} : « ${label(o)} » est aussi juste`);
    }
  } else if (c.type === "QCM_INVERSE") {
    if (!c.frenchTranslation) bad("sens-absent", "");
    if (opts.length < 2) bad("moins-de-deux-choix", String(opts.length));
    if (right.length !== 1) bad("bonne-reponse-pas-unique", `${right.length} bonne(s) réponse(s)`);
    const ar = (o: (typeof opts)[number]) => o.arabicText ?? o.text;
    if (opts.some((o) => !ar(o)?.trim())) bad("choix-vide", "");
    for (const o of opts) if (!o.correct && isMeaning(ar(o), c.frenchTranslation)) bad("mauvaise-reponse-juste", `« ${ar(o)} » veut aussi dire ${c.frenchTranslation}`);
    if (right[0] && meaningsOf(ar(right[0])).length && !isMeaning(ar(right[0]), c.frenchTranslation)) bad("bonne-reponse-fausse", `${ar(right[0])} ≠ ${c.frenchTranslation}`);
    if (new Set(opts.map((o) => ar(o).normalize("NFC").trim())).size !== opts.length) bad("choix-en-double", "deux choix arabes identiques");
  } else if (c.type === "VRAI_FAUX") {
    if (!c.arabicWord || !c.frenchTranslation) bad("mot-ou-sens-absent", "");
    const vrai = opts.find((o) => o.text === "VRAI"), faux = opts.find((o) => o.text === "FAUX");
    if (!vrai || !faux || opts.length !== 2) bad("vrai-faux-incomplet", opts.map((o) => o.text).join(","));
    else {
      if (vrai.correct === faux.correct) bad("bonne-reponse-pas-unique", "vrai et faux ont la même valeur");
      if (meaningsOf(c.arabicWord).length && vrai.correct !== isMeaning(c.arabicWord, c.frenchTranslation)) bad("vrai-faux-inverse", `${c.arabicWord} = ${c.frenchTranslation} ? réponse attendue : ${vrai.correct ? "vrai" : "faux"}`);
    }
  } else if (c.type === "ANAGRAM") {
    if (!c.arabicWord || !c.frenchTranslation) bad("mot-ou-sens-absent", "");
    const tiles = opts.map((o) => (o.arabicText || o.text).normalize("NFC"));
    if (tiles.length < 2) bad("mot-d-une-lettre", c.arabicWord ?? "");
    if (tiles.some((t) => !t.trim())) bad("lettre-vide", c.arabicWord ?? "");
    if (tiles.some((t) => !/[\u0621-\u064A\u0671-\u06D3]/.test(t))) bad("lettre-qui-n-en-est-pas-une", `${c.arabicWord} : ${tiles.join(" ")}`);
    if (c.arabicWord && multiset(tiles) !== multiset(splitArabicLetters(c.arabicWord.normalize("NFC")))) bad("mot-impossible-a-reconstituer", `${c.arabicWord} avec ${tiles.join(" ")}`);
  } else if (c.type === "MATCHING" || c.type === "FLASHCARD") {
    const pairs = opts.filter((o) => o.arabicText && o.frenchText);
    if (pairs.length !== opts.length) bad("paire-incomplete", "");
    if (pairs.length < (c.type === "MATCHING" ? 2 : 1)) bad("pas-assez-de-paires", String(pairs.length));
    if (new Set(pairs.map((o) => o.pairIndex ?? o.id)).size !== pairs.length) bad("paires-confondues", "deux paires ont le même numéro");
    for (let i = 0; i < pairs.length; i++)
      for (let j = i + 1; j < pairs.length; j++) {
        // Tolerated in the discovery cards: their pairing accepts either meaning tile (see MatchBoard).
        if (c.type === "MATCHING" && sameMeaning(pairs[i].frenchText, pairs[j].frenchText)) bad("deux-paires-meme-sens", `${pairs[i].frenchText} / ${pairs[j].frenchText}`);
        if (pairs[i].arabicText!.normalize("NFC") === pairs[j].arabicText!.normalize("NFC")) bad("deux-paires-meme-mot", pairs[i].arabicText!);
      }
    for (const o of pairs) if (meaningsOf(o.arabicText).length && !isMeaning(o.arabicText, o.frenchText)) bad("paire-fausse", `${o.arabicText} ≠ ${o.frenchText}`);
  } else if (c.type === "SPOT_THE_ERROR") {
    const wrong = opts.filter((o) => !o.correct);
    if (opts.length < 3) bad("pas-assez-de-paires", String(opts.length));
    if (wrong.length !== 1) bad("bonne-reponse-pas-unique", `${wrong.length} paire(s) fausse(s)`);
    for (const o of wrong) if (isMeaning(o.arabicText, o.frenchText)) bad("paire-fausse-en-fait-juste", `${o.arabicText} = ${o.frenchText}`);
    for (const o of opts) if (o.correct && meaningsOf(o.arabicText).length && !isMeaning(o.arabicText, o.frenchText)) bad("paire-juste-en-fait-fausse", `${o.arabicText} ≠ ${o.frenchText}`);
    if (new Set(opts.map((o) => (o.arabicText ?? "").normalize("NFC"))).size !== opts.length) bad("deux-paires-meme-mot", "");
  }

  // The voice: a word asked on its own should have its clip (not blocking: the button is hidden without one).
  if (c.arabicWord && c.type !== "ANAGRAM" && !hasWordAudio(c.arabicWord)) out.push({ code: "voix-absente", detail: c.arabicWord, serious: false });
  return out;
}

/** What translation can break: two choices that end up with the same label, a text left in French. */
function checkLocale(c: ReturnType<typeof normalizeChallenge>, fr: ReturnType<typeof normalizeChallenge>, locale: Locale): Issue[] {
  const out: Issue[] = [];
  const opts = c.challengeOptions ?? [];
  const label = (o: (typeof opts)[number]) => o.frenchText ?? o.text;
  if (CHOICE.has(c.type) || c.type === "OPPOSITE") {
    const right = opts.find((o) => o.correct);
    for (const o of opts) if (!o.correct && right && low(label(o)) === low(label(right))) out.push({ code: "meme-libelle-que-la-bonne-reponse", detail: label(o), locale, serious: true });
    if (new Set(opts.map((o) => low(label(o)))).size !== opts.length) out.push({ code: "choix-en-double", detail: opts.map(label).join(" | "), locale, serious: true });
  }
  if (c.type === "MATCHING" || c.type === "FLASHCARD" || c.type === "SPOT_THE_ERROR") {
    const labels = opts.map((o) => low(o.frenchText));
    if (c.type === "MATCHING" && new Set(labels).size !== labels.length) out.push({ code: "deux-paires-meme-libelle", detail: opts.map((o) => o.frenchText).join(" | "), locale, serious: true });
  }
  if (locale !== "fr") {
    const frOpts = fr.challengeOptions ?? [];
    if (c.question === fr.question && /[a-zà-ÿ]{4}/i.test(c.question)) out.push({ code: "consigne-non-traduite", detail: c.question, locale, serious: false });
    opts.forEach((o, i) => {
      const f = frOpts[i];
      if (f && o.frenchText && o.frenchText === f.frenchText && !["VRAI", "FAUX"].includes(o.text) && /[a-zà-ÿ]{3}/i.test(o.frenchText) && !/^[A-Z][a-zé]+$/.test(o.frenchText)) out.push({ code: "sens-non-traduit", detail: o.frenchText, locale, serious: false });
    });
  }
  return out;
}

export function auditChallenge(raw: RawChallenge): Issue[] {
  const fr = normalizeChallenge(raw, "fr");
  const issues = [...checkMeaning(fr), ...checkLocale(fr, fr, "fr")];
  for (const locale of LOCALES) if (locale !== "fr") issues.push(...checkLocale(normalizeChallenge(raw, locale), fr, locale));
  return issues;
}

export type AuditReport = { challenges: number; lessons: number; serious: number; minor: number; byCode: { code: string; serious: boolean; count: number; examples: string[] }[] };

/** Runs the check on a set of exercises and groups what it finds by kind, with a few examples each. */
export function auditAll(rows: (RawChallenge & { lessonTitle?: string })[], emptyLessons: string[] = []): AuditReport {
  const groups = new Map<string, { serious: boolean; count: number; examples: string[] }>();
  let serious = 0, minor = 0;
  // A level without any exercise would open straight on its end screen.
  if (emptyLessons.length) { serious += emptyLessons.length; groups.set("niveau-vide", { serious: true, count: emptyLessons.length, examples: emptyLessons.slice(0, 5) }); }
  for (const row of rows) {
    for (const issue of auditChallenge(row)) {
      if (issue.serious) serious++; else minor++;
      const key = issue.code + (issue.locale && issue.locale !== "fr" ? ` (${issue.locale})` : "");
      const g = groups.get(key) ?? { serious: issue.serious, count: 0, examples: [] };
      g.count++;
      if (g.examples.length < 5) g.examples.push(`${row.lessonTitle ? row.lessonTitle + " · " : ""}${row.type} #${row.id}${issue.detail ? " : " + issue.detail : ""}`);
      groups.set(key, g);
    }
  }
  const byCode = Array.from(groups.entries()).map(([code, g]) => ({ code, ...g })).sort((a, b) => Number(b.serious) - Number(a.serious) || b.count - a.count);
  return { challenges: rows.length, lessons: new Set(rows.map((r) => r.lessonId)).size, serious, minor, byCode };
}
