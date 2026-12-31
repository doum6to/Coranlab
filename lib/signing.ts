import "server-only";
import crypto from "crypto";

/**
 * Signatures of the links carried by our e-mails (unsubscribe, back to the payment, stop a
 * monthly support). A link must keep working for as long as the message sits in a mailbox, so a
 * new link is signed with the first key available, but a link signed with any of the earlier
 * ones is still accepted: adding or changing a key in the settings breaks nothing already sent.
 */
const keys = (fallback: string) => [process.env.LEAD_UNSUB_SECRET, process.env.CRON_SECRET, fallback].filter((k): k is string => !!k);
const hmac = (key: string, text: string) => crypto.createHmac("sha256", key).update(text).digest("hex").slice(0, 32);

export const signText = (text: string, fallback: string) => hmac(keys(fallback)[0], text);

export function verifyText(text: string, token: string, fallback: string): boolean {
  const given = Buffer.from(token);
  return keys(fallback).some((key) => {
    const expected = Buffer.from(hmac(key, text));
    return expected.length === given.length && crypto.timingSafeEqual(expected, given);
  });
}
