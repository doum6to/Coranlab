"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { COMMENCER_PATHS } from "@/lib/commencer-paths";
import { localeFromBrowser } from "@/lib/i18n/locales";

const DOOR = { en: "Start in English", es: "Empezar en español" } as const;

/** The home page is in French: a visitor whose browser is in English or Spanish gets a way to the start in that language. */
export function LanguageDoor() {
  const [lang, setLang] = useState<"en" | "es" | null>(null);
  useEffect(() => {
    const found = localeFromBrowser(navigator.language);
    if (found === "en" || found === "es") setLang(found);
  }, []);
  if (!lang) return null;
  return (
    <Link href={COMMENCER_PATHS[lang]} lang={lang} className="flex min-h-[44px] items-center justify-center text-base font-bold text-[#6967FB] underline underline-offset-4">
      {DOOR[lang]}
    </Link>
  );
}
