"use client";

import { usePathname } from "next/navigation";

import { HOME_COPY, HOME_PATHS, homeLocaleOf } from "@/lib/home-i18n";
import { LOCALE_COOKIE_NAME, LOCALE_NAMES, LOCALES } from "@/lib/i18n/locales";

/** FR · EN · ES on the home page. The choice is remembered, and wins over the language of the browser. */
export function LanguageSwitch() {
  const current = homeLocaleOf(usePathname());
  if (!current) return null;
  return (
    <nav aria-label={HOME_COPY[current].language} className="flex items-center">
      {LOCALES.map((l) => (
        // A plain link: the address "/" is decided by the server, from the choice just saved.
        <a
          key={l}
          href={HOME_PATHS[l]}
          lang={l}
          aria-label={LOCALE_NAMES[l]}
          aria-current={l === current ? "true" : undefined}
          onClick={() => { document.cookie = `${LOCALE_COOKIE_NAME}=${l};path=/;max-age=31536000;samesite=lax`; }}
          className={`flex h-11 min-w-[40px] items-center justify-center rounded-full px-2 text-[0.875rem] font-bold transition-colors hover:bg-neutral-100 ${l === current ? "text-[#6967FB]" : "text-brilliant-muted"}`}
        >
          {l.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}
