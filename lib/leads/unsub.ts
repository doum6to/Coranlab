import "server-only";

import { signText, verifyText } from "@/lib/signing";

/**
 * Stateless unsubscribe tokens for lead emails. We sign the (lowercased) email
 * with an HMAC so the unsubscribe link needs no per-lead token stored in the DB.
 * Keys, and why older ones stay valid: see lib/signing.ts.
 */
const FALLBACK = "quranlab-leads-unsub";

export function signEmail(email: string): string {
  return signText(email.trim().toLowerCase(), FALLBACK);
}

export function verifyEmailToken(email: string, token: string): boolean {
  return !!token && verifyText(email.trim().toLowerCase(), token, FALLBACK);
}

/** Builds the absolute unsubscribe URL for a lead email. */
export function unsubscribeUrl(email: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://www.quranlab.app";
  const e = encodeURIComponent(email.trim().toLowerCase());
  return `${base}/api/leads/unsubscribe?e=${e}&t=${signEmail(email)}`;
}
