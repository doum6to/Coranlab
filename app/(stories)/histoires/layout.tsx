import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { VT323 } from "next/font/google";

import { LANTERN, PixelIcon } from "@/components/stories/pixel-icon";
import { STORIES, STORIES_COPY } from "@/lib/stories/config";
import { SERIES } from "@/lib/stories/episodes";

import "./stories.css";

// One pixel typeface for titles, labels and amounts. Chosen for its figures: a 5 that cannot
// be read as an S and a clear euro sign, which matters on a page where people pick an amount.
const pixel = VT323({
  weight: "400",
  subsets: ["latin"],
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
export const viewport: Viewport = { themeColor: "#0E0B22" };

export default function StoriesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`st-root ${pixel.variable}`}>
      <header className="sticky top-0 z-40 border-b-4 border-[#1B1740] bg-[#0E0B22]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link href={`${STORIES.base}/soutenir`} className="flex min-h-[44px] items-center gap-3" aria-label={STORIES.name}>
            <PixelIcon {...LANTERN} size={26} />
            <span className="st-px text-[1.625rem]">{STORIES.name}</span>
          </Link>
          <a href="#soutien" className="st-btn st-btn-sm">{STORIES_COPY.nav.support}</a>
        </div>
      </header>
      {children}
      <footer className="mx-auto max-w-[1160px] px-5 pb-12 pt-6 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t-4 border-[#1B1740] pt-6 text-[0.875rem] text-[var(--st-muted)]">
          <PixelIcon {...LANTERN} size={18} />
          <span className="whitespace-nowrap">© {new Date().getFullYear()} {STORIES_COPY.footer}</span>
          <Link href={`${STORIES.base}/gerer`} className="inline-flex min-h-[44px] w-full items-center underline sm:ml-auto sm:w-auto decoration-[#3A3272] decoration-2 underline-offset-4 hover:text-[var(--st-cream)]">{STORIES_COPY.footerManage}</Link>
        </div>
      </footer>
    </div>
  );
}
