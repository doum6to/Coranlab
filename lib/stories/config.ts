/**
 * The pixel stories site (/histoires): a second site that lives in this project, with its own
 * look. Everything a non-developer may want to change is here: name, goal, amounts and texts.
 */
export const STORIES = {
  /** Name of the series, shown in the header, on the payment page and in the e-mails. */
  name: "Quranlab Stories",
  base: "/histoires",
  currency: "EUR" as const,
  /**
   * Goals of the counter, in euros, smallest first. The counter never goes back to zero: once
   * a goal is reached, the page aims at the next one by itself.
   */
  goals: [1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000],
  /** Preset amounts, in euros. */
  amounts: [5, 10, 25, 50, 100, 250],
  defaultAmount: 10,
  minEuros: 1,
  maxEuros: 2000,
  /** Upper bound of a monthly support, lower on purpose: it is charged again every month. */
  maxMonthlyEuros: 500,
} as const;

export const STORIES_COPY = {
  nav: { support: "Soutenir" },
  hero: {
    title: ["Aide le prochain épisode", "à\u00a0voir le\u00a0jour."],
    lead: "Sami, Inès et Ammi Bachir racontent des histoires vraies du Coran et des hadiths, en pixel art. Chaque épisode demande des heures d'écriture, de dessin et de montage.",
    cta: "Soutenir",
  },
  goal: {
    title: "Le compteur du projet",
    raised: "récoltés",
    of: "sur",
    /** Shown once a first goal is passed. */
    reached: "Objectif de {done} atteint. On vise maintenant {goal}.",
    allReached: "Objectif de {done} atteint. Merci à vous tous.",
    supportersOne: "personne soutient les histoires",
    supportersMany: "personnes soutiennent les histoires",
    empty: "Personne encore. La première pierre peut être la tienne.",
    points: [
      { title: "Tout va dans les épisodes", text: "Ce que tu donnes paie le temps de fabrication et les outils. Rien d'autre." },
      { title: "Une fois ou chaque mois", text: "Tu choisis le montant et le rythme. Le soutien mensuel s'arrête quand tu veux, sans donner de raison." },
    ],
  },
  form: {
    title: "Choisis ton soutien",
    custom: "Autre montant",
    showName: "Afficher mon nom dans la liste des soutiens",
    namePlaceholder: "Ton prénom ou ton pseudo",
    pay: "Soutenir de",
    perMonth: "par mois",
    monthlyFallback: "Soutenir chaque mois",
    paying: "Ouverture du paiement…",
    secure: "Paiement sécurisé par Stripe : carte, Apple Pay ou Google Pay.",
    monthlyNote: "Le soutien mensuel s'arrête quand tu veux, depuis le lien reçu par e-mail.",
    notDeductible: "Ce soutien n'est pas un don déductible des impôts.",
    invalid: "Choisis un montant entre {min} € et {max} €.",
    invalidMonthly: "Pour un soutien mensuel, choisis un montant entre {min} € et {max} €.",
    error: "Le paiement n'a pas pu s'ouvrir. Réessaie dans un instant.",
  },
  episodes: {
    title: "Les épisodes déjà faits",
    lead: "Choisis une histoire pour lire son résumé.",
    label: "Épisode",
    sources: "Source",
    sourcesMany: "Sources",
  },
  /** The small pause button of the header. */
  motion: { play: "Lancer les animations", stop: "Couper les animations" },
  /** What the three narrators say on the opening scene. Between asterisks: shown in gold. */
  camp: {
    alt: "Au coucher du soleil, Sami le dromadaire, Inès la taupe et Ammi Bachir la tortue discutent autour d'un feu de camp.",
    lines: [
      { who: "ammi", text: "Approche, *le feu est encore chaud.*" },
      { who: "sami", text: "On a encore *plein d'histoires* à te raconter !" },
      { who: "ines", text: "Et derrière chacune, *des heures de travail.*" },
      { who: "ammi", text: "Un petit coup de main, et *la suivante arrive.*" },
    ],
  },
  workshop: {
    title: "L'atelier",
    lead: "Comment un épisode se fabrique, étape par étape.",
    /** Two lines of episode 1, played in step 4. */
    dialogue: [
      { who: "sami", text: "99 *?!*" },
      { who: "ammi", text: "Attends, *écoute la suite.*" },
    ],
    steps: [
      { title: "Sources et script", text: "L'histoire est vérifiée, puis écrite scène par scène.", alt: "Dans une bibliothèque, Inès écrit une page, Ammi Bachir questionne une ligne, elle la corrige et il approuve." },
      { title: "Décors en pixel", text: "Chaque lieu est posé sur une petite grille, un carré à la fois.", alt: "Un jardin apparaît carré par carré pendant que Sami boit son thé, puis Sami sursaute en le voyant fini." },
      { title: "Animation", text: "Les dessins s'enchaînent, et le personnage se met à courir.", alt: "Un homme décomposé dessin par dessin, puis qui court dans le désert." },
      { title: "Dialogues et sons", text: "Les répliques s'écrivent à l'écran, avec l'ambiance et les bruitages.", alt: "Sami et Ammi Bachir se parlent près du feu, au-dessus d'une piste sonore." },
      { title: "Montage", text: "Tout est assemblé, relu, corrigé, puis publié.", alt: "La nuit, Sami et Inès regardent les épisodes projetés sur un drap." },
    ],
    outro: "Un épisode, c'est beaucoup d'heures et pas mal d'essais ratés. Ton soutien fait arriver le suivant.",
  },
  board: {
    title: "Celles et ceux qui soutiennent",
    recent: "Récents",
    top: "Plus grands",
    anonymous: "Anonyme",
    monthly: "chaque mois",
    empty: "La liste est vide pour l'instant. Ton nom peut être le premier.",
    alt: "La nuit, Ammi Bachir veille près du feu pendant que le chien dort à côté de lui.",
  },
  thanks: {
    alt: "Inès, Ammi Bachir et Sami serrés les uns contre les autres sous un ciel étoilé.",
    title: "Merci.",
    withAmount: "Ton soutien de {amount} est bien arrivé.",
    generic: "Si ton paiement est allé au bout, il apparaîtra dans le compteur dans quelques instants.",
    text: "Il part directement dans la fabrication du prochain épisode.",
    withAmountMonthly: "Ton soutien de {amount} par mois est en place.",
    textMonthly: "Tu reçois un e-mail avec le lien pour l'arrêter quand tu veux.",
    manage: "Gérer mon soutien mensuel",
    back: "Revenir à la page",
  },
  manage: {
    title: "Ton soutien mensuel",
    current: "Tu soutiens les histoires de {amount} par mois.",
    next: "Prochain paiement le {date}.",
    stop: "Arrêter mon soutien mensuel",
    stopping: "Arrêt en cours…",
    stopNote: "L'arrêt est immédiat : plus aucun paiement ne sera fait.",
    stopped: "Ton soutien mensuel est arrêté. Plus aucun paiement ne sera fait. Merci pour tout ce que tu as donné.",
    alreadyStopped: "Ce soutien mensuel est déjà arrêté. Plus aucun paiement ne sera fait.",
    failed: "L'arrêt n'a pas fonctionné. Réessaie dans un instant, ou réponds à l'e-mail de confirmation.",
    invalid: "Ce lien n'est pas valide. Demande-le à nouveau ci-dessous.",
    askTitle: "Recevoir mon lien",
    askLead: "Écris l'adresse e-mail utilisée pour le paiement. Si un soutien mensuel existe pour cette adresse, tu reçois le lien pour le gérer.",
    askPlaceholder: "Ton adresse e-mail",
    askCta: "Envoyer le lien",
    askSending: "Envoi…",
    askDone: "Si un soutien mensuel existe pour cette adresse, un e-mail vient de partir. Pense à regarder les indésirables.",
    back: "Revenir à la page de soutien",
  },
  footerManage: "Gérer mon soutien mensuel",
  footer: "Quranlab Stories",
} as const;

/** The goal in progress for an amount raised, and the last one reached. Both in cents. */
export function goalFor(raisedCents: number): { goal: number; reached: number | null; ratio: number } {
  const cents = STORIES.goals.map((g) => g * 100);
  const goal = cents.find((g) => g > raisedCents) ?? cents[cents.length - 1];
  const reached = cents.filter((g) => g <= raisedCents).pop() ?? null;
  return { goal, reached, ratio: Math.max(0, Math.min(1, raisedCents / goal)) };
}

export const euros = (cents: number) =>
  (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) + "\u00a0€";
