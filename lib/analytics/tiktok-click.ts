import "server-only";
import { cookies, headers } from "next/headers";

/**
 * What lets TikTok tie a sale to the ad that brought the buyer, read when the checkout is
 * created (the only moment we still have the visitor's browser in front of us) and carried in
 * the Stripe session's metadata to the webhook, which reports the sale server-side:
 *  - the click id TikTok puts in the landing address (`ttclid`, kept in a cookie by the site
 *    and by the pixel), and the pixel's own browser id (`_ttp`);
 *  - the visitor's IP address and browser, which TikTok uses to match when the ids are missing;
 *  - the page the checkout was started from.
 * Without them a server-side event reaches TikTok but can rarely be attributed to a campaign.
 */
const clip = (v: string | undefined | null, max = 400) => (v ? v.slice(0, max) : "");

export function tiktokClickMeta(): Record<string, string> {
  try {
    const jar = cookies();
    const h = headers();
    const out: Record<string, string> = {
      tt_clid: clip(jar.get("ttclid")?.value || jar.get("ql_ttclid")?.value),
      tt_ttp: clip(jar.get("_ttp")?.value, 100),
      tt_ip: clip((h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip"), 60),
      tt_ua: clip(h.get("user-agent")),
      tt_url: clip(h.get("referer")),
    };
    for (const k of Object.keys(out)) if (!out[k]) delete out[k];
    return out;
  } catch {
    return {}; // outside a request (a script, a test): nothing to add
  }
}

/** The same values, read back from the Stripe session in the webhook. */
export function tiktokUserFromMeta(meta: Record<string, string> | null | undefined) {
  return {
    ttclid: meta?.tt_clid || undefined,
    ttp: meta?.tt_ttp || undefined,
    ip: meta?.tt_ip || undefined,
    userAgent: meta?.tt_ua || undefined,
    url: meta?.tt_url || undefined,
  };
}
