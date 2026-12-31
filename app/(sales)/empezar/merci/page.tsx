import type { Metadata } from "next";

import { LocaleProvider } from "@/components/i18n/locale-provider";
import { CommencerMerciView } from "../../commencer/merci/merci-view";

export const metadata: Metadata = { title: "Acceso activado — Quranlab", robots: { index: false, follow: false } };

export default function CommencerEsMerci({ searchParams }: { searchParams?: { session_id?: string; upsell?: string; item?: string } }) {
  return (
    <LocaleProvider locale="es">
      <CommencerMerciView searchParams={searchParams} locale="es" />
    </LocaleProvider>
  );
}
