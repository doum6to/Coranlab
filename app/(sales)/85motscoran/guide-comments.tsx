import s from "./page.module.css";

/** Real comments left on TikTok, about the first version of the PDF. */
const COMMENTS = [
  {
    name: "Moisix._",
    date: "30 avril 2025",
    text: "Honnêtement, je ne m'attendais pas à une telle qualité pour ce prix. C'est une excellente surprise et je recommande ce produit à 100%.",
  },
  {
    name: "Azzedine",
    date: "9 juillet 2025",
    text: "Je viens de l'acheter, il a l'air très complet. Qu'Allah vous récompense !",
  },
];

export function GuideComments() {
  return (
    <div className={s.said}>
      {COMMENTS.map((c) => (
        <figure key={c.name}>
          <p>{c.text}</p>
          <figcaption>
            {c.name}, sur TikTok le {c.date}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
