import { LocaleProvider } from "@/components/i18n/locale-provider";

import { HomeHero } from "../home-hero";
import { homeMetadata } from "../home-metadata";

export const dynamic = "force-static";
export const revalidate = 3600;

export const metadata = homeMetadata("es");

export default function Page() {
  return (
    <LocaleProvider locale="es">
      <HomeHero locale="es" />
    </LocaleProvider>
  );
}
