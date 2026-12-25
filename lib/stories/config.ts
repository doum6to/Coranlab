/**
 * The pixel stories site (/histoires): a second site that lives in this project, with its own
 * look. Everything a non-developer may want to change is here: name, goal, amounts and texts.
 */
export const STORIES = {
  /** Working name, shown in the header and on the payment page. */
  name: "Histoires en pixel",
  base: "/histoires",
  currency: "EUR" as const,
  /** Goal of the bar, in cents. Set to null to hide the goal and show only the amount raised. */
  goalCents: 100_000 as number | null,
  /** Preset amounts, in euros. */
  amounts: [5, 10, 25, 50, 100, 250],
  defaultAmount: 10,
  minEuros: 1,
  maxEuros: 2000,
} as const;

export const STORIES_COPY = {
  nav: { support: "Soutenir" },
  hero: {
    eyebrow: "Soutenir les histoires",
    title: ["Aide le prochain épisode", "à\u00a0voir le\u00a0jour."],
    lead: "Des histoires racontées en pixel art, un épisode après l'autre. Chacun demande des heures d'écriture, de dessin, de voix et de montage.",
    cta: "Soutenir",
  },
  goal: {
    title: "Le compteur du prochain épisode",
    raised: "récoltés",
    of: "sur",
    supportersOne: "personne soutient les histoires",
    supportersMany: "personnes soutiennent les histoires",
    empty: "Personne encore. La première pierre peut être la tienne.",
    points: [
      { title: "Tout va dans les épisodes", text: "Ce que tu donnes paie le temps de fabrication, les voix et les outils. Rien d'autre." },
      { title: "Un paiement, pas un abonnement", text: "Tu choisis le montant, tu paies une fois. Rien ne se renouvelle tout seul." },
    ],
  },
  form: {
    eyebrow: "Choisis ton soutien",
    title: "Rends possible le prochain épisode",
    custom: "Autre montant",
    showName: "Afficher mon nom dans la liste des soutiens",
    namePlaceholder: "Ton prénom ou ton pseudo",
    pay: "Soutenir de",
    paying: "Ouverture du paiement…",
    secure: "Paiement sécurisé par Stripe : carte, Apple Pay ou Google Pay.",
    notDeductible: "Paiement unique. Ce soutien n'est pas un don déductible des impôts.",
    invalid: "Choisis un montant entre {min} € et {max} €.",
    error: "Le paiement n'a pas pu s'ouvrir. Réessaie dans un instant.",
  },
  workshop: {
    title: "L'atelier",
    lead: "Comment un épisode se fabrique, étape par étape.",
    steps: [
      { title: "Sources et script", text: "L'histoire est vérifiée, puis écrite scène par scène." },
      { title: "Décors en pixel", text: "Chaque lieu est posé sur une petite grille, un carré à la fois." },
      { title: "Animation", text: "Les images s'enchaînent pour donner vie à la scène." },
      { title: "Voix et son", text: "La narration est enregistrée, puis calée sur l'image." },
      { title: "Montage", text: "Tout est assemblé, relu, corrigé, puis publié." },
    ],
    outro: "Un épisode, c'est beaucoup d'heures et pas mal d'essais ratés. Ton soutien fait arriver le suivant.",
  },
  board: {
    title: "Celles et ceux qui soutiennent",
    recent: "Récents",
    top: "Plus grands",
    anonymous: "Anonyme",
    empty: "La liste est vide pour l'instant. Ton nom peut être le premier.",
  },
  thanks: {
    title: "Merci.",
    withAmount: "Ton soutien de {amount} est bien arrivé.",
    generic: "Si ton paiement est allé au bout, il apparaîtra dans le compteur dans quelques instants.",
    text: "Il part directement dans la fabrication du prochain épisode.",
    back: "Revenir à la page",
  },
  footer: "Histoires en pixel",
} as const;

/** The palette of the site: a desert at night. Used by the page and by the drawn scenes. */
export const PX = {
  ink: "#0E0B22",
  night: "#15113A",
  surface: "#1B1740",
  raised: "#262052",
  line: "#3A3272",
  cream: "#F6ECD6",
  muted: "#A9A3CC",
  amber: "#F5A742",
  amberDark: "#B86A1E",
  flame: "#FF7A3D",
  oasis: "#56D3A8",
  oasisDark: "#1F7F6B",
  rose: "#D9647F",
} as const;

export const euros = (cents: number) =>
  (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) + "\u00a0€";
