"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { HOME_COPY, HOME_PATHS, homeLocaleOf } from "@/lib/home-i18n";

export function HeaderLogo() {
  const locale = homeLocaleOf(usePathname());
  return (
    <Link href={HOME_PATHS[locale ?? "fr"]} prefetch={false} className="flex items-center">
      <Image src="/quranlab-logo.svg" alt="Quranlab" width={140} height={56} className="h-11 w-auto sm:h-14" priority />
    </Link>
  );
}

export function HeaderLogin() {
  const locale = homeLocaleOf(usePathname());
  // On a phone the home page already has this button under its headline: the languages take the room.
  return (
    <Link href={locale && locale !== "fr" ? `/auth/login?lang=${locale}` : "/auth/login"} className={`${locale ? "hidden sm:flex" : "flex"} h-11 items-center whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-semibold text-brilliant-text transition-colors hover:bg-neutral-100`}>
      {HOME_COPY[locale ?? "fr"].loginShort}
    </Link>
  );
}
