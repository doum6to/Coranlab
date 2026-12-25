/**
 * The pixel stories site (/histoires): a second site that lives in this project, with its own
 * look. Everything a non-developer may want to change is here: name, goal, amounts and texts.
 */
export const STORIES = {
  /** Name of the series, shown in the header, on the payment page and in the e-mails. */
  name: "Quranlab Stories",
  base: "/histoires",
  currency: "EUR" as const,
  /** Goal of the bar, in cents. Set to null to hide the goal and show only the amount raised. */
  goalCents: 100_000 as number | null,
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
    eyebrow: "Soutenir les histoires",
    title: ["Aide le prochain épisode", "à\u00a0voir le\u00a0jour."],
    lead: "Sami, Inès et Ammi Bachir racontent des histoires vraies du Coran et des hadiths, en pixel art. Chaque épisode demande des heures d'écriture, de dessin et de montage.",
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
      { title: "Tout va dans les épisodes", text: "Ce que tu donnes paie le temps de fabrication et les outils. Rien d'autre." },
      { title: "Une fois ou chaque mois", text: "Tu choisis le montant et le rythme. Le soutien mensuel s'arrête quand tu veux, sans donner de raison." },
    ],
  },
  form: {
    eyebrow: "Choisis ton soutien",
    title: "Rends possible le prochain épisode",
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
  camp: {
    title: "Autour du feu",
    lead: "Chaque histoire commence ici, au coucher du soleil.",
  },
  workshop: {
    title: "L'atelier",
    lead: "Comment un épisode se fabrique, étape par étape.",
    steps: [
      { title: "Sources et script", text: "L'histoire est vérifiée, puis écrite scène par scène." },
      { title: "Décors en pixel", text: "Chaque lieu est posé sur une petite grille, un carré à la fois." },
      { title: "Animation", text: "Les images s'enchaînent pour donner vie à la scène." },
      { title: "Dialogues et sons", text: "Les répliques s'écrivent à l'écran, avec l'ambiance et les bruitages." },
      { title: "Montage", text: "Tout est assemblé, relu, corrigé, puis publié." },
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
  },
  thanks: {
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
