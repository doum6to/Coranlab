import type { Metadata, Viewport } from "next";

import { StaticOnboarding, type StaticOnboardingParams } from "../commencer/static-onboarding";

// Country detection reads request headers → rendered per request.
export const dynamic = "force-dynamic";

// The funnel is white up to the top edge: the browser bar matches it.
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export const metadata: Metadata = {
  title: "Entiende el Corán — Quranlab",
  robots: { index: false, follow: false },
};

export default function Page({ searchParams }: { searchParams?: StaticOnboardingParams }) {
  return <StaticOnboarding locale="es" searchParams={searchParams} />;
}
