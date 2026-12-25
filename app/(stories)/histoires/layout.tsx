import type { Metadata, Viewport } from "next";
import Link from "next/link";
import localFont from "next/font/local";

import { MotionToggle } from "@/components/stories/motion";
import { LANTERN, PixelIcon } from "@/components/stories/pixel-icon";
import { STORIES, STORIES_COPY } from "@/lib/stories/config";
import { SERIES } from "@/lib/stories/episodes";

import "./stories.css";

// The typeface closest to the one of the episodes' dialogue boxes, with clear figures and a
// clear euro sign, which matters on a page where people pick an amount.
const pixel = localFont({
  src: "./jersey15.woff2", // Jersey 15, SIL Open Font License
  weight: "400",
  variable: "--font-pixel",
  display: "swap",
  fallback: ["ui-monospace", "Courier New", "monospace"],
});

/**
 * The pixel stories site: a second site inside this project, with its own header, colours and
 * typeface. Nothing of Quranlab's interface shows here. It is not indexed for now: the page is
 * reachable by its address only, until its owner decides to open it.
 */
export const metadata: Metadata = {
  title: { default: STORIES.name, template: `%s · ${STORIES.name}` },
  description: SERIES.description,
  applicationName: STORIES.name,
  robots: { index: false, follow: false },
  appleWebApp: { capable: false, title: STORIES.name },
  manifest: null,
};
export const viewport: Viewport = { themeColor: "#1A0F24" };

export default function StoriesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`st-root ${pixel.variable}`}>
      <header className="sticky top-0 z-40 bg-[var(--st-ink)]">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center gap-2 px-5 sm:px-8">
          <Link href={`${STORIES.base}/soutenir`} className="mr-auto flex min-h-[44px] items-center gap-3" aria-label={STORIES.name}>
            <PixelIcon {...LANTERN} size={26} className="shrink-0 max-[379px]:hidden" />
            <span className="st-px whitespace-nowrap text-[1.625rem] max-[359px]:text-[1.375rem] sm:text-[1.75rem]">{STORIES.name}</span>
          </Link>
          <MotionToggle />
          <a href={`${STORIES.base}/soutenir#soutien`} className="st-btn st-btn-sm">{STORIES_COPY.nav.support}</a>
        </div>
      </header>
      {children}
      <footer className="bg-[var(--st-ink)]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-x-3 gap-y-1 px-5 py-6 text-[0.875rem] text-[var(--st-muted)] sm:px-8">
          <PixelIcon {...LANTERN} size={18} />
          <span className="whitespace-nowrap">© {new Date().getFullYear()} {STORIES_COPY.footer}</span>
          <Link href={`${STORIES.base}/gerer`} className="st-link inline-flex min-h-[44px] w-full items-center sm:ml-auto sm:w-auto">{STORIES_COPY.footerManage}</Link>
        </div>
      </footer>
    </div>
  );
}
