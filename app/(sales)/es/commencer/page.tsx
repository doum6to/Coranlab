import { redirect } from "next/navigation";

/** Same shape as /en/commencer: whoever types it lands on the Spanish onboarding. */
export default function EsCommencerRedirect({ searchParams }: { searchParams?: { step?: string } }) {
  redirect(searchParams?.step === "paywall" ? "/empezar?step=paywall" : "/empezar");
}
