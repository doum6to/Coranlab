import type { Metadata } from "next";

import { HOME_COPY, HOME_PATHS } from "@/lib/home-i18n";
import type { Locale } from "@/lib/i18n/locales";

const SITE = "https://www.quranlab.app";
const OG_LOCALE: Record<Locale, string> = { fr: "fr_FR", en: "en_GB", es: "es_ES" };
const urlOf = (l: Locale) => (l === "fr" ? SITE : `${SITE}${HOME_PATHS[l]}`);

/** Title, description and links to the other languages, so search engines show each reader their version. */
export function homeMetadata(locale: Locale): Metadata {
  const { metaTitle: title, metaDescription: description } = HOME_COPY[locale];
  return {
    title,
    description,
    openGraph: { title, description, url: urlOf(locale), siteName: "Quranlab", locale: OG_LOCALE[locale], type: "website", images: [{ url: `${SITE}/og.png`, width: 1200, height: 630, alt: "Quranlab" }] },
    twitter: { card: "summary_large_image", title, description, images: [`${SITE}/og.png`] },
    alternates: { canonical: urlOf(locale), languages: { fr: urlOf("fr"), en: urlOf("en"), es: urlOf("es"), "x-default": urlOf("fr") } },
  };
}
