"use server";

import { createUpsellSession } from "@/lib/upsell-sessions";

const message = (e: unknown) => (e as Error)?.message || "Erreur inconnue";

/** An offer of the thank-you page, paid in the sheet that opens over it. */
export async function createUpsellEmbeddedCheckout(item: string, originalSessionId: string): Promise<{ clientSecret: string | null } | { error: string }> {
  try {
    const session = await createUpsellSession(item, originalSessionId, "page");
    return session ? { clientSecret: session.client_secret } : { error: "Offre indisponible." };
  } catch (e) {
    console.error("[CommencerUpsell] Error:", e);
    return { error: message(e) };
  }
}

/** The same offer on Stripe's own page, when the form cannot be shown here. */
export async function createUpsellCheckout(item: string, originalSessionId: string): Promise<{ url: string | null } | { error: string }> {
  try {
    const session = await createUpsellSession(item, originalSessionId, "hosted");
    return session ? { url: session.url } : { error: "Offre indisponible." };
  } catch (e) {
    console.error("[CommencerUpsell] Error:", e);
    return { error: message(e) };
  }
}
