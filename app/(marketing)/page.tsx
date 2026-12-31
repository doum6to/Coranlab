import type { Metadata } from "next";
import { JsonLd } from "@/components/blog/json-ld";

import { HomeHero } from "./home-hero";
import { homeMetadata } from "./home-metadata";

// Fully static — served from the CDN with no server-side auth lookup.
export const dynamic = "force-static";
export const revalidate = 3600;

export const metadata: Metadata = {
  ...homeMetadata("fr"),
  keywords: [
    "apprendre le coran",
    "vocabulaire coranique",
    "apprendre l'arabe coranique",
    "apprentissage coran en ligne",
    "mémoriser le coran",
    "hifz coran",
    "tajwid débutant",
  ],
};

/**
 * Home page: Koji, the headline, the two ways in (new here → the guided start at /commencer,
 * already a learner → login) and one real exercise to try. The sales pages live on their own
 * URLs (/offre-a-vie, /comprendre-le-coran), fed by ads. English and Spanish: /en and /es, chosen
 * by the middleware from the language of the visitor.
 */
export default function Home() {
  return (
    <>
      <JsonLd type="website" />
      <HomeHero locale="fr" />
    </>
  );
}
