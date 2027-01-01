"use server";

import { createGuideUpsellSession } from "@/lib/guide-upsell";

/** The du'as book offered after the guide, paid in the sheet that opens over the page. */
export async function createGuideUpsellEmbedded(guideSession: string): Promise<{ clientSecret: string | null } | { error: string }> {
  try {
    const session = await createGuideUpsellSession(guideSession, "page");
    return session ? { clientSecret: session.client_secret } : { error: "Offre indisponible." };
  } catch (e) {
    console.error("[guide-upsell] embedded checkout failed:", e);
    return { error: "Une erreur est survenue." };
  }
}

/** The same payment on Stripe's own page, when the form cannot be shown here. */
export async function createGuideUpsellHosted(guideSession: string): Promise<{ url: string | null } | { error: string }> {
  try {
    const session = await createGuideUpsellSession(guideSession, "hosted");
    return session ? { url: session.url } : { error: "Offre indisponible." };
  } catch (e) {
    console.error("[guide-upsell] hosted checkout failed:", e);
    return { error: "Une erreur est survenue." };
  }
}
