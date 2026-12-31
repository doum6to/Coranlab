import { LOCALES, localeFromBrowser, type Locale } from "@/lib/i18n/locales";

/** Address of the home page in each language (French at the root). */
export const HOME_PATHS: Record<Locale, string> = { fr: "/", en: "/en", es: "/es" };

/** Language of a home address, null for any other page. */
export const homeLocaleOf = (pathname: string | null): Locale | null => LOCALES.find((l) => HOME_PATHS[l] === pathname) ?? null;

// Countries where French is widely read: a phone left in English there says little about its owner.
const FRENCH_COUNTRIES = new Set(["FR", "BE", "LU", "MC", "CH", "MA", "DZ", "TN", "SN", "ML", "CI", "GN", "BF", "NE", "TG", "BJ", "CM", "GA", "CG", "CD", "TD", "DJ", "KM", "MR", "MG", "MU", "RE", "YT", "GP", "MQ", "GF", "NC", "PF"]);

/**
 * Language of the home page for a visitor: their own choice first, then the first language of
 * their browser. English is only taken when nothing says the visitor reads French.
 */
export function pickHomeLocale(chosen: Locale | null, acceptLanguage: string | null, country: string | null): Locale {
  if (chosen) return chosen;
  const langs = (acceptLanguage ?? "").split(",").map((p) => localeFromBrowser(p.split(";")[0]?.trim())).filter((l): l is Locale => l !== null);
  const first = langs[0] ?? "fr";
  if (first === "en" && (langs.includes("fr") || FRENCH_COUNTRIES.has((country ?? "").toUpperCase()))) return "fr";
  return first;
}

type HomeCopy = {
  metaTitle: string; metaDescription: string;
  bubble: [string, string]; title: [string, string, string]; intro: string; start: string; login: string;
  tryLabel: string; question: string; answers: string; right: string; wrong: string; prayer: string; verse: string; next: string;
  /** Meanings offered for the word of the demonstration (lib/home-demo.ts). */
  answer: string; choices: string[];
  loginShort: string; language: string; rights: string; terms: string; privacy: string;
};

export const HOME_COPY: Record<Locale, HomeCopy> = {
  fr: {
    metaTitle: "Quranlab — Apprends 85% des mots du Coran",
    metaDescription: "Application pour apprendre le vocabulaire du Coran. Maîtrise 85% des mots coraniques avec des leçons interactives et des exercices adaptés.",
    bubble: ["Tu récites ces mots.", "Tu les comprends\u00a0?"],
    title: ["Comprends ", "enfin", " ce que tu récites."],
    intro: "Apprends les mots qui composent 85\u00a0% du Coran, quelques minutes par jour, avec des leçons courtes et des exercices.",
    start: "Je suis nouveau", login: "Se connecter",
    tryLabel: "Essaie", question: "Que veut dire ce mot\u00a0?", answers: "Réponses",
    right: "Exact.", wrong: "C'est « Guide-nous ».", prayer: "Tu le dis à chaque prière\u00a0:", verse: "Al-Fatiha, verset", next: "Continuer ma première leçon",
    answer: "Guide-nous", choices: ["Pardonne-nous", "Guide-nous", "Protège-nous"],
    loginShort: "Connexion", language: "Langue", rights: "Tous droits réservés.", terms: "Conditions", privacy: "Confidentialité",
  },
  en: {
    metaTitle: "Quranlab — Learn 85% of the words of the Qur'an",
    metaDescription: "Learn the vocabulary of the Qur'an: the words that make up 85% of the text, with short interactive lessons and exercises.",
    bubble: ["You recite these words.", "Do you understand them?"],
    title: ["", "Finally", " understand what you recite."],
    intro: "Learn the words that make up 85% of the Qur'an, a few minutes a day, with short lessons and exercises.",
    start: "I'm new here", login: "Log in",
    tryLabel: "Try it", question: "What does this word mean?", answers: "Answers",
    right: "Correct.", wrong: "It means “Guide us”.", prayer: "You say it in every prayer:", verse: "Al-Fatiha, verse", next: "Continue my first lesson",
    answer: "Guide us", choices: ["Forgive us", "Guide us", "Protect us"],
    loginShort: "Log in", language: "Language", rights: "All rights reserved.", terms: "Terms", privacy: "Privacy",
  },
  es: {
    metaTitle: "Quranlab — Aprende el 85% de las palabras del Corán",
    metaDescription: "Aprende el vocabulario del Corán: las palabras que forman el 85% del texto, con lecciones cortas e interactivas y ejercicios.",
    bubble: ["Recitas estas palabras.", "¿Las entiendes?"],
    title: ["Entiende ", "por fin", " lo que recitas."],
    intro: "Aprende las palabras que forman el 85\u00a0% del Corán, unos minutos al día, con lecciones cortas y ejercicios.",
    start: "Empezar ahora", login: "Iniciar sesión",
    tryLabel: "Prueba", question: "¿Qué significa esta palabra?", answers: "Respuestas",
    right: "¡Correcto!", wrong: "Significa «Guíanos».", prayer: "Lo dices en cada oración:", verse: "Al-Fatiha, versículo", next: "Continuar mi primera lección",
    answer: "Guíanos", choices: ["Perdónanos", "Guíanos", "Protégenos"],
    loginShort: "Iniciar sesión", language: "Idioma", rights: "Todos los derechos reservados.", terms: "Condiciones", privacy: "Privacidad",
  },
};
