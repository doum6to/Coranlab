/**
 * The series and its finished episodes. Names, titles, summaries and sources are the author's
 * own, copied from the series file of the Pixel Art project: change them here, nowhere else.
 * Each poster is a frame of the episode itself, on its exact pixel grid (135 × 146).
 */
export const SERIES = {
  description: "Des histoires vraies du Coran et des hadiths, racontées en pixel art autour du feu par Sami, Inès et Ammi Bachir.",
  /** The three who tell the stories. The colour is the one of their name tag in the episodes. */
  narrators: [
    { name: "Sami", kind: "le dromadaire", color: "#E5566A" },
    { name: "Inès", kind: "la taupe", color: "#E77FB3" },
    { name: "Ammi Bachir", kind: "la tortue", color: "#9CC45A" },
  ],
} as const;

export type Episode = {
  number: number;
  title: string;
  summary: string;
  /** Where the story comes from: hadith collections with their number, or a passage of the Qur'an. */
  sources: readonly string[];
  seconds: number;
  poster: string;
  /** What the poster shows, for screen readers. */
  posterAlt: string;
};

export const POSTER_SIZE = { width: 135, height: 146 } as const;

export const EPISODES: readonly Episode[] = [
  {
    number: 1,
    title: "L'homme qui avait tué 99 personnes",
    summary: "Un homme a tué 99 personnes et se demande s'il peut encore être pardonné. Un moine lui répond que non, et il le tue aussi : ça fait cent. Un savant lui dit alors que rien ne l'empêche de revenir vers Allah, et l'envoie vers une terre où les gens L'adorent. Il se met en route, mais la mort le rattrape à la moitié du chemin. Quand on mesure la distance, il est plus proche de la bonne terre, d'un seul empan.",
    sources: ["Sahih Muslim 2766", "Sahih al-Bukhari 3470"],
    seconds: 159.8,
    poster: "/stories/episodes/01.png",
    posterAlt: "Dans une bibliothèque, un savant vêtu de vert montre une direction à un homme au foulard rouge.",
  },
  {
    number: 2,
    title: "Les trois hommes dans la grotte",
    summary: "Trois hommes s'abritent de la pluie dans une grotte, et un rocher en bouche l'entrée. Chacun demande à Allah de les délivrer en citant une bonne action faite rien que pour Lui : l'un a veillé toute la nuit pour ses parents, l'autre a renoncé à une relation interdite, le dernier a rendu à un ouvrier bien plus que son salaire. À chaque invocation le passage s'agrandit, jusqu'à ce que la grotte s'ouvre.",
    sources: ["Sahih al-Bukhari 5974", "Sahih Muslim 2743"],
    seconds: 178.9,
    poster: "/stories/episodes/02.png",
    posterAlt: "Trois hommes au fond d'une grotte sombre, deux d'entre eux à genoux.",
  },
  {
    number: 3,
    title: "L'homme et le chien assoiffé",
    summary: "Un homme assoiffé descend dans un puits pour boire. En remontant, il voit un chien qui lèche la terre humide tant il a soif. Il redescend, remplit sa chaussure d'eau, la remonte entre ses dents et donne à boire au chien. Allah l'en remercie et lui pardonne.",
    sources: ["Sahih al-Bukhari 2363", "Sahih Muslim 2244"],
    seconds: 113.5,
    poster: "/stories/episodes/03.png",
    posterAlt: "Dans le désert, près d'un puits, un homme accroupi fait boire un chien dans sa chaussure.",
  },
  {
    number: 4,
    title: "La jarre d'or",
    summary: "Un homme achète un terrain et y découvre une jarre pleine d'or. Il veut la rendre au vendeur, qui refuse : il a vendu la terre avec tout ce qu'elle contient. Aucun des deux ne veut garder l'or, alors ils demandent à quelqu'un de trancher. Sa réponse : mariez le fils de l'un à la fille de l'autre, dépensez cet or pour eux et donnez-en une part aux pauvres.",
    sources: ["Sahih al-Bukhari 3472", "Sahih Muslim 1721"],
    seconds: 109.6,
    poster: "/stories/episodes/04.png",
    posterAlt: "Un homme à genoux devant une jarre pleine d'or, au bord du trou qu'il vient de creuser.",
  },
  {
    number: 5,
    title: "Les gens du jardin",
    summary: "Des hommes jurent de cueillir les fruits de leur jardin dès le matin, sans dire « si Allah le veut » et sans rien laisser aux pauvres. Pendant la nuit, un malheur envoyé par Allah passe sur le jardin. Au matin, il ne reste plus rien. Ils reconnaissent leur injustice et se tournent vers leur Seigneur.",
    sources: ["Coran 68:17-33"],
    seconds: 134.3,
    poster: "/stories/episodes/05.png",
    posterAlt: "Trois hommes marchent devant un jardin aux arbres chargés de fruits.",
  },
];

/** "2 min 40" for 159.8 seconds. */
export function duration(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}\u00a0min\u00a0${String(total % 60).padStart(2, "0")}`;
}
