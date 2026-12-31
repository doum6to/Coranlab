import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Gift } from "lucide-react";

import { isAppGiftActive } from "@/lib/app-gift";
import { BuyButton, StickyBuy } from "./buy-button";
import { GuideComments } from "./guide-comments";
import { KojiHead } from "./koji-head";
import { TrackView } from "./track-view";
import { LessonDemo } from "./lesson-demo";
import { TryWords } from "./try-words";
import s from "./page.module.css";

export const dynamic = "force-static";
// Rebuilt every hour, so the gift disappears by itself when it ends.
export const revalidate = 3600;

const URL = "https://www.quranlab.app/85motscoran";
const TITLE = "85 % des mots du Coran, le guide PDF";
const DESCRIPTION =
  "Apprends d'abord les mots que tu entends tout le temps dans le Coran. 460 mots en 35 listes, chacun avec son verset, en arabe, en phonétique et en français.";

export const metadata: Metadata = {
  title: `${TITLE} | Quranlab`,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    siteName: "Quranlab",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "https://www.quranlab.app/85mots/partage.jpg",
        width: 1200,
        height: 630,
        alt: "85 % des mots du Coran",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["https://www.quranlab.app/85mots/partage.jpg"],
  },
  alternates: { canonical: URL },
};

const PAGES = [
  "le mot comment, kayfa, avec un chameau",
  "le mot ceux-ci",
  "la mer, bahr",
  "les mots comme, pour et de",
  "la ville, madîna",
  "le verbe porter, hamala",
  "trois questions pour t'entraîner",
  "la fiche mémo d'une liste",
];

export default function Page85MotsCoran() {
  const gift = isAppGiftActive();
  const cta = gift ? "Je veux le guide et l'app" : "Je veux le guide";

  return (
    <main className={s.page}>
      <TrackView />

      {gift && (
        <div className={s.gift}>
          <Gift size={22} aria-hidden />
          <span>
            Jusqu&apos;au Ramadan, l&apos;app Quranlab est offerte à vie avec le
            guide
          </span>
        </div>
      )}

      <section className={s.hero}>
        <div className={s.in}>
          <Link href="/" className={s.logo} aria-label="Accueil Quranlab">
            <Image src="/quranlab-logo.svg" alt="Quranlab" width={110} height={44} priority />
          </Link>
          <h1>Apprends d&apos;abord les mots que tu entends tout le temps.</h1>
        </div>
        <KojiHead />
        <div className={s.under}>
          <div className={s.in}>
            <p>
              85 % des mots du Coran dans un guide PDF
              {gift && ", avec l'accès à vie à l'app"}.
            </p>
            <BuyButton id="premier-bouton">{cta}</BuyButton>
          </div>
        </div>
      </section>

      <TryWords />

      <div className={s.in}>
        <p>
          Dhâlika, lâ et fî sont dans les premières listes de mon guide. Ce sont
          des petits mots, on passe souvent dessus sans y faire attention, alors
          qu&apos;ils reviennent partout dans le Coran.
        </p>
        <p>
          Il y a 460 mots, rangés en 35 listes : les petits mots d&apos;abord,
          puis les noms (Allah, les prophètes, la foi, le Jour dernier), et les
          verbes à la fin. Chaque mot est montré dans un verset. À la fin de
          chaque liste, tu as trois questions et une fiche pour réviser.
        </p>
      </div>

      <div className={s.pages} tabIndex={0} role="group" aria-label="Pages du guide">
        {PAGES.map((alt, i) => (
          <Image
            key={alt}
            src={`/85mots/page-${i + 1}.webp`}
            alt={`Page du guide : ${alt}`}
            width={640}
            height={960}
            sizes="250px"
          />
        ))}
      </div>

      <div className={s.in}>
        <p>
          Les pages sont faites pour ton téléphone, avec un à trois mots par
          page. Les verbes, c&apos;est la partie la plus dure, prends ton temps
          dessus.
        </p>
        <p>
          La phonétique est écrite à côté de chaque mot. Les versets, eux, sont
          seulement en arabe et en français, donc c&apos;est mieux si tu sais
          déjà lire l&apos;arabe, même lentement.
        </p>
        {gift && (
          <p>
            Si tu commences maintenant, tu peux finir les 7 premières listes
            avant le Ramadan in shâ Allah. Tu verras la différence pendant
            tarawih, quand tu commenceras à attraper des mots au passage.
          </p>
        )}

        {gift && (
          <>
            <h2 className={s.sub}>L&apos;app Quranlab est offerte à vie</h2>
            <p>
              Le guide t&apos;explique les mots, et dans l&apos;app tu
              t&apos;entraînes à les retenir, avec la voix et la phonétique.
              Essaie une petite leçon :
            </p>
            <LessonDemo />
          </>
        )}

        <h2 className={s.sub}>Ce qu&apos;ils ont dit de la première version</h2>
        <GuideComments />

        <div className={s.offer}>
          <Image
            src="/85mots/couverture.webp"
            alt="Couverture du guide"
            width={640}
            height={960}
            sizes="112px"
          />
          <div>
            <h2>85 % des mots du Coran</h2>
            <div className={s.price}>9,99 €</div>
            <p>
              Le PDF de 326 pages, reçu par mail après le paiement
              {gift && ", et ton accès à vie à l'app Quranlab"}. Tu paies une
              seule fois.
            </p>
          </div>
        </div>
        <BuyButton>{cta}</BuyButton>
      </div>

      <section className={`${s.in} ${s.qa}`}>
        <h2>Questions</h2>
        <h3>C&apos;est quoi, les 85 % ?</h3>
        <p>
          C&apos;est la part des mots du Coran que les listes couvrent. Tu vas
          reconnaître beaucoup de mots, mais pour comprendre un verset en
          entier, il te faudra quand même un tafsir.
        </p>
        {gift && (
          <>
            <h3>L&apos;app est vraiment offerte ?</h3>
            <p>
              Oui, à vie, si tu prends le guide avant le Ramadan. Tu n&apos;as
              pas d&apos;abonnement à payer. Le bouton pour l&apos;activer est
              dans le mail, avec le PDF.
            </p>
            <h3>J&apos;ai déjà un compte Quranlab.</h3>
            <p>
              Connecte-toi, puis touche le bouton du mail, et ton compte passe
              à vie.
              Si tu avais un abonnement, il s&apos;arrête à la fin de la période
              déjà payée.
            </p>
          </>
        )}
        <h3>Je peux être remboursé ?</h3>
        <p>
          Le PDF part tout de suite, donc il ne se rend pas. Si quelque chose ne
          va pas, écris-moi et on regarde ensemble.
        </p>
        <h3>Je n&apos;ai pas reçu le PDF.</h3>
        <p>
          Regarde dans tes spams, sinon écris-moi à{" "}
          <a href="mailto:contact@quranlab.app">contact@quranlab.app</a> et je te
          le renvoie.
        </p>
      </section>

      <StickyBuy after="premier-bouton" except="essai-app">{cta}</StickyBuy>
    </main>
  );
}
