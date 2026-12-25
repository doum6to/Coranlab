import "server-only";
import crypto from "crypto";
import type Stripe from "stripe";

import { getResend } from "@/lib/email/resend";
import { stripe } from "@/lib/stripe";
import { STORIES, euros } from "@/lib/stories/config";

/**
 * Monthly support of the pixel stories site: a Stripe subscription marked productType
 * "donation". Nothing about it is stored outside Stripe except the payments themselves
 * (lib/stories/donations.ts).
 *
 * A supporter stops it from a page of this site, reached by a signed link: the link is in the
 * confirmation e-mail, and can be sent again to the address used for the payment.
 */
const SECRET = process.env.LEAD_UNSUB_SECRET || process.env.CRON_SECRET || "quranlab-leads-unsub";
const SUB_ID = /^sub_[A-Za-z0-9]+$/;

const siteBase = () => (process.env.NEXT_PUBLIC_APP_URL || "https://www.quranlab.app").replace(/\/$/, "");

export function signMonthly(subscriptionId: string): string {
  return crypto.createHmac("sha256", SECRET).update(`stories-monthly:${subscriptionId}`).digest("hex").slice(0, 32);
}

export function verifyMonthly(subscriptionId: unknown, key: unknown): subscriptionId is string {
  if (typeof subscriptionId !== "string" || typeof key !== "string" || !SUB_ID.test(subscriptionId)) return false;
  const a = Buffer.from(signMonthly(subscriptionId));
  const b = Buffer.from(key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** The page where this monthly support can be stopped. Only our e-mails carry this link. */
export function manageUrl(subscriptionId: string): string {
  return `${siteBase()}${STORIES.base}/gerer?s=${subscriptionId}&k=${signMonthly(subscriptionId)}`;
}

export const isDonationSubscription = (sub: Pick<Stripe.Subscription, "metadata"> | null | undefined) => sub?.metadata?.productType === "donation";

export type MonthlySupport = { id: string; amountCents: number; active: boolean; nextAt: string | null };

function describe(sub: Stripe.Subscription): MonthlySupport {
  const item = sub.items.data[0];
  const active = (sub.status === "active" || sub.status === "past_due") && !sub.cancel_at_period_end;
  return {
    id: sub.id,
    amountCents: (item?.price.unit_amount ?? 0) * (item?.quantity ?? 1),
    active,
    nextAt: active && sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
  };
}

/** The monthly support behind a link, or null when the id is not one of this site's. */
export async function getMonthlySupport(subscriptionId: string): Promise<MonthlySupport | null> {
  try {
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    return isDonationSubscription(sub) ? describe(sub) : null;
  } catch (e) {
    console.error("[stories] monthly support not found:", (e as Error)?.message || e);
    return null;
  }
}

/** Stops a monthly support at once: no further charge. Only ever touches this site's subscriptions. */
export async function cancelMonthlySupport(subscriptionId: string): Promise<boolean> {
  try {
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    if (!isDonationSubscription(sub)) return false;
    if (sub.status === "canceled") return true;
    await stripe.subscriptions.cancel(subscriptionId);
    return true;
  } catch (e) {
    console.error("[stories] monthly support not stopped:", (e as Error)?.message || e);
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* E-mails                                                             */

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch] as string);

function shell(title: string, paragraphs: string[], button: { href: string; label: string } | null, fine: string): string {
  const p = paragraphs.map((t) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2B2547;">${t}</p>`).join("");
  const b = button
    ? `<p style="margin:8px 0 24px;"><a href="${esc(button.href)}" style="display:inline-block;background:#F5A742;color:#1B1208;font-weight:700;font-size:16px;line-height:1;padding:16px 24px;text-decoration:none;border-bottom:4px solid #B86A1E;">${esc(button.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#F6ECD6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6ECD6;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:4px solid #1B1740;"><tr><td style="background:#1B1740;padding:16px 24px;font-size:16px;font-weight:700;letter-spacing:0.04em;color:#F6ECD6;">${esc(STORIES.name)}</td></tr>
<tr><td style="padding:28px 24px 8px;"><h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#1B1740;">${esc(title)}</h1>${p}${b}<p style="margin:0 0 20px;font-size:13px;line-height:1.6;color:#6B6585;">${fine}</p></td></tr></table>
</td></tr></table></body></html>`;
}

const frDate = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/** The confirmation of a monthly support. Exported so its content can be checked without sending. */
export function renderMonthlyConfirmation(input: { amountCents: number; subscriptionId: string; nextAt: string | null }): { subject: string; html: string } {
  const amount = esc(euros(input.amountCents));
  return {
    subject: `Ton soutien mensuel est en place (${euros(input.amountCents)} par mois)`,
    html: shell(
      "Merci pour ton soutien mensuel",
      [
        `Ton soutien de <strong>${amount} par mois</strong> est en place. Le premier paiement vient d'être fait${input.nextAt ? `, le prochain aura lieu le ${esc(frDate(input.nextAt))}` : ""}.`,
        "Il finance la fabrication des prochains épisodes.",
        "Tu peux l'arrêter quand tu veux, sans donner de raison. Le bouton ci-dessous ouvre la page pour le faire : garde cet e-mail.",
      ],
      { href: manageUrl(input.subscriptionId), label: "Gérer mon soutien mensuel" },
      "Tu reçois cet e-mail parce que tu as mis en place un soutien mensuel. Une question ? Réponds simplement à ce message.",
    ),
  };
}

/** The e-mail sent when someone asks for their link again. */
export function renderManageLinks(supports: MonthlySupport[]): { subject: string; html: string } {
  const lines = supports.map((s) => `<a href="${esc(manageUrl(s.id))}" style="color:#B86A1E;font-weight:700;">Gérer mon soutien de ${esc(euros(s.amountCents))} par mois</a>`);
  return {
    subject: "Le lien pour gérer ton soutien mensuel",
    html: shell(
      "Ton soutien mensuel",
      ["Tu as demandé le lien pour gérer ton soutien mensuel. Le voici :", ...lines, "Depuis cette page, tu peux l'arrêter quand tu veux."],
      null,
      "Si tu n'as rien demandé, ignore ce message : rien ne change.",
    ),
  };
}

export type Mail = { to: string; subject: string; html: string };
export type Sender = (mail: Mail) => Promise<boolean>;

/** Same address as the rest of the project's e-mails, under the name of the stories site. */
function fromHeader(): string {
  const configured = process.env.RESEND_FROM_EMAIL || "Quranlab <contact@quranlab.app>";
  const address = configured.match(/<([^>]+)>/)?.[1] ?? configured.trim();
  return `${STORIES.name} <${address}>`;
}

export const resendSender: Sender = async (mail) => {
  if (!process.env.RESEND_API_KEY) {
    console.error("[stories] e-mail not sent: RESEND_API_KEY missing");
    return false;
  }
  try {
    const { error } = await getResend().emails.send({ from: fromHeader(), to: mail.to, replyTo: process.env.RESEND_REPLY_TO || "qalbanah@gmail.com", subject: mail.subject, html: mail.html });
    if (error) console.error("[stories] e-mail failed:", error.name, error.message);
    return !error;
  } catch (e) {
    console.error("[stories] e-mail threw:", (e as Error)?.message || e);
    return false;
  }
};

export async function sendMonthlyConfirmation(input: { email: string; amountCents: number; subscriptionId: string }, send: Sender = resendSender): Promise<boolean> {
  const support = await getMonthlySupport(input.subscriptionId);
  const mail = renderMonthlyConfirmation({ amountCents: input.amountCents, subscriptionId: input.subscriptionId, nextAt: support?.nextAt ?? null });
  return send({ to: input.email, ...mail });
}

/**
 * Sends the manage link(s) to an address, when that address has a running monthly support.
 * Says nothing to the caller about whether one exists.
 */
export async function sendManageLinks(emailRaw: string, send: Sender = resendSender): Promise<void> {
  const email = emailRaw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return;
  try {
    const customers = await stripe.customers.list({ email, limit: 10 });
    const found: MonthlySupport[] = [];
    for (const customer of customers.data) {
      const subs = await stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 20 });
      for (const sub of subs.data) {
        if (!isDonationSubscription(sub)) continue;
        const d = describe(sub);
        if (d.active) found.push(d);
      }
    }
    if (found.length === 0) return;
    await send({ to: email, ...renderManageLinks(found) });
  } catch (e) {
    console.error("[stories] manage link not sent:", (e as Error)?.message || e);
  }
}
