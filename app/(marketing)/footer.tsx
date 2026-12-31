"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { HOME_COPY, homeLocaleOf } from "@/lib/home-i18n";

export const Footer = () => {
  const c = HOME_COPY[homeLocaleOf(usePathname()) ?? "fr"];
  return (
    <footer className="w-full border-t border-brilliant-border px-5 py-5">
      <div className="mx-auto flex max-w-screen-lg flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[0.8125rem] text-brilliant-muted">
        <p>© {new Date().getFullYear()} Quranlab. {c.rights}</p>
        <span aria-hidden className="hidden sm:inline">·</span>
        <Link href="/conditions" className="hover:underline">
          {c.terms}
        </Link>
        <Link href="/confidentialite" className="hover:underline">
          {c.privacy}
        </Link>
      </div>
    </footer>
  );
};
