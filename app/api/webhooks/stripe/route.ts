import crypto from "crypto";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

import db from "@/db/drizzle";
import { stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { coursePurchase, userSubscription } from "@/db/schema";
import { upsertSubscriptionRow } from "@/lib/stripe-sync";
import { sendCoursePurchaseEmail } from "@/lib/email/send-course-email";
import { sendSubscriptionWelcomeEmail } from "@/lib/email/send-subscription-email";
import { getVipDriveUrl } from "@/lib/vip";
import { fulfillDriveCardOrder } from "@/lib/drive-product";
import { sendBookPurchaseEmail } from "@/lib/email/send-book-email";
import { emailLocale } from "@/lib/email/locale";
import { getBooksContent } from "@/lib/books-content";
import { isBookSlug, bookPurchaseType, localizeBook } from "@/lib/books-shared";
import {
  sendTrialWelcome,
  sendTrialEndingSoon,
  sendPaymentSucceeded,
  sendPaymentFailed,
} from "@/lib/email/send-trial-emails";
import { ttqServerTrack } from "@/lib/analytics/tiktok-server";
import { tiktokUserFromMeta } from "@/lib/analytics/tiktok-click";
import { recordAddonEvent, recordPurchaseEvent } from "@/lib/analytics/purchase-event";
import { claimConfirmationMail, recordDonation, releaseConfirmationMail } from "@/lib/stories/donations";
import { isDonationSubscription, sendMonthlyConfirmation } from "@/lib/stories/monthly";

/**
 * Opens a Stripe Billing Portal session for the given customer so they can
 * manage their subscription (cancel, update card). Used in trial-ending and
 * payment-failed emails.
 */
async function billingPortalUrlFor(customerId: string): Promise<string> {
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: absoluteUrl("/settings"),
    });
    return session.url;
  } catch (err) {
    console.error("[Webhook] billingPortal error:", err);
    return absoluteUrl("/settings");
  }
}

/**
 * Sentinel "already expired" date used to revoke premium access
 * immediately. Set far in the past so it defeats the DAY_IN_MS grace
 * period in getUserSubscription()'s isActive check — a failed charge or a
 * cancelled/past_due subscription loses access right away, not 24h later.
 * A later successful retry (invoice.payment_succeeded) restores a real
 * future period end.
 */
const ACCESS_REVOKED = new Date(0);

export async function POST(req: Request) {
  const body = await req.text();
  const signature = headers().get("Stripe-Signature") as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (error: any) {
    return new NextResponse(`Webhook error: ${error.message}`, {
      status: 400,
    });
  }

  // --- 1. New subscription or one-time payment completed via Checkout ---
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    // --- 1a-bis. Standalone "Lire l'arabe en 7h" video course (anonymous) ---
    if (session.metadata?.productType === "arabic_course") {
      const email =
        session.customer_details?.email || session.customer_email;
      if (!email) {
        console.error("[Webhook] Arabic course purchase missing email", session.id);
        return new NextResponse("Email required", { status: 400 });
      }

      try {
        await db
          .insert(coursePurchase)
          .values({
            email: email.toLowerCase(),
            stripeSessionId: session.id,
            stripeCustomerId: (session.customer as string) || null,
            stripeSubscriptionId: null,
            hasAppSubscription: false,
            productType: "arabic_course",
            activationToken: crypto.randomUUID(),
          })
          .onConflictDoNothing({ target: coursePurchase.stripeSessionId });
      } catch (err: any) {
        console.error("[Webhook] DB insert failed for arabic course", err);
        return new NextResponse(`DB insert error: ${err.message}`, {
          status: 500,
        });
      }

      await recordAddonEvent(session, "arabic_course");
      try {
        const amountCents = session.amount_total ?? 2700;
        await ttqServerTrack("CompletePayment", {
          event_id: session.id,
          ...tiktokUserFromMeta(session.metadata),
          email,
          value: amountCents / 100,
          currency: (session.currency || "eur").toUpperCase(),
          contentId: "arabic_course",
          contentName: "Lire l'arabe en 7h",
          contentCategory: "course",
        });
      } catch (err) {
        console.error("[Webhook] TikTok tracking failed (arabic)", err);
      }

      return new NextResponse(null, { status: 200 });
    }

    // --- 1a-ter. Single ebook (Boutique / /commencer upsell), one-time payment ---
    if (session.metadata?.productType === "book") {
      const email = session.customer_details?.email || session.customer_email;
      const slug = session.metadata?.bookSlug;
      if (!email || !isBookSlug(slug)) {
        console.error("[Webhook] Book purchase missing email/slug", session.id);
        return new NextResponse("Email and book required", { status: 400 });
      }
      try {
        await db
          .insert(coursePurchase)
          .values({
            email: email.toLowerCase(),
            stripeSessionId: session.id,
            stripeCustomerId: (session.customer as string) || null,
            stripeSubscriptionId: null,
            hasAppSubscription: false,
            productType: bookPurchaseType(slug),
            activationToken: crypto.randomUUID(),
          })
          .onConflictDoNothing({ target: coursePurchase.stripeSessionId });
      } catch (err: any) {
        console.error("[Webhook] DB insert failed for book", err);
        return new NextResponse(`DB insert error: ${err.message}`, { status: 500 });
      }
      await recordAddonEvent(session, bookPurchaseType(slug));
      try {
        const { books } = await getBooksContent();
        const mailLocale = emailLocale(session.metadata?.locale, session.locale);
        const found = books.find((b) => b.slug === slug);
        const title = found ? localizeBook(found, mailLocale).title : "Quranlab";
        const r = await sendBookPurchaseEmail({ email, title, locale: mailLocale });
        if (!r.ok) console.error("[Webhook] book email failed:", r.error);
        await ttqServerTrack("CompletePayment", {
          event_id: session.id,
          ...tiktokUserFromMeta(session.metadata),
          email,
          value: (session.amount_total ?? 0) / 100,
          currency: (session.currency || "eur").toUpperCase(),
          contentId: `book_${slug}`,
          contentName: title,
          contentCategory: "ebook",
        });
      } catch (err) {
        console.error("[Webhook] book post-processing failed", err);
      }
      return new NextResponse(null, { status: 200 });
    }

    // --- Support payment of the pixel stories site (once, or the first month of a monthly
    // support): recorded, nothing else. No account, no course, no Quranlab subscription.
    // A failure answers 500 so Stripe delivers the event again.
    if (session.metadata?.productType === "donation") {
      if (session.payment_status !== "paid") return new NextResponse(null, { status: 200 });
      const donationSubId = session.mode === "subscription" && typeof session.subscription === "string" ? session.subscription : null;
      try {
        await recordDonation({ sessionId: session.id, amountCents: session.amount_total ?? 0, currency: session.currency ?? "eur", displayName: session.metadata.display_name ?? null, subscriptionId: donationSubId });
      } catch (err) {
        console.error("[Webhook] donation not recorded", session.id, err);
        return new NextResponse("Donation not recorded", { status: 500 });
      }
      // A monthly support gets one e-mail: it carries the link to stop it.
      const donorEmail = session.customer_details?.email || session.customer_email;
      if (donationSubId && donorEmail) {
        try {
          if (await claimConfirmationMail(session.id)) {
            const sent = await sendMonthlyConfirmation({ email: donorEmail, amountCents: session.amount_total ?? 0, subscriptionId: donationSubId });
            if (!sent) await releaseConfirmationMail(session.id);
          }
        } catch (err) {
          console.error("[Webhook] monthly support e-mail failed", session.id, err);
        }
      }
      return new NextResponse(null, { status: 200 });
    }

    // --- 1aa. Drive-delivery product (e.g. /duas): email a Drive link only ---
    if (session.metadata?.productType === "drive") {
      await fulfillDriveCardOrder(session.id);
      return new NextResponse(null, { status: 200 });
    }

    // --- 1a. Course purchase via /85motscoran (anonymous, no userId) ---
    if (session.metadata?.productType === "course") {
      const email =
        session.customer_details?.email || session.customer_email;
      if (!email) {
        console.error("[Webhook] Course purchase missing email", session.id);
        return new NextResponse("Email required", { status: 400 });
      }

      const hasApp = session.metadata.hasApp === "true";
      const activationToken = crypto.randomUUID();
      // /coran buyers get the SAME product as other-platform (VIP) buyers:
      // premium + the dedicated VIP Drive. Tag the purchase with a "vip_"
      // customer id so the linked subscription is recognised as VIP.
      const isCoran = session.metadata?.variant === "coran";
      const customerId = isCoran
        ? `vip_coran_${session.id}`
        : (session.customer as string) || null;

      // 1. Record the purchase in our DB — this is the source of truth for
      //    "did the customer actually pay?". If this fails we want Stripe
      //    to retry, so we still throw here.
      try {
        const inserted = await db
          .insert(coursePurchase)
          .values({
            email: email.toLowerCase(),
            stripeSessionId: session.id,
            stripeCustomerId: customerId,
            stripeSubscriptionId:
              (session.subscription as string | null) || null,
            hasAppSubscription: hasApp,
            activationToken,
          })
          .onConflictDoNothing({ target: coursePurchase.stripeSessionId })
          .returning({ id: coursePurchase.id });
        // Sale analytics, attributed to its landing — only when WE created the
        // row (exactly-once vs the /merci reconcile). The TikTok CompletePayment
        // is sent by the pre-existing step 3 below (single sender, no dup).
        if (inserted.length > 0) {
          await recordPurchaseEvent(session);
        }
      } catch (err: any) {
        console.error("[Webhook] DB insert failed for course purchase", err);
        return new NextResponse(`DB insert error: ${err.message}`, {
          status: 500,
        });
      }

      // 2. Try to send the email — but never fail the webhook on this.
      //    If Resend rejects (unverified domain, rate limit, etc.), the
      //    purchase is still recorded. We log loudly and let an admin
      //    retry via /api/admin/resend-course-emails.
      //    /coran buyers get the VIP Drive link in their email.
      // /apprendre-coran buyers get a subscription-specific email (create your
      // account, no PDF/pack), not the "85% des mots" course email.
      const isSubscriptionFunnel =
        session.metadata?.offer === "apprendre_coran" ||
        session.metadata?.offer === "commencer";
      const driveUrl = isCoran ? (await getVipDriveUrl()) ?? undefined : undefined;
      const mailLocale = emailLocale(session.metadata?.locale, session.locale);
      const sendResult = isSubscriptionFunnel
        ? await sendSubscriptionWelcomeEmail({ email, activationToken, locale: mailLocale })
        : await sendCoursePurchaseEmail({
            email,
            hasApp,
            activationToken,
            driveUrl,
            locale: mailLocale,
          });

      if (sendResult.ok) {
        try {
          await db
            .update(coursePurchase)
            .set({ emailSentAt: new Date() })
            .where(eq(coursePurchase.stripeSessionId, session.id));
        } catch (err: any) {
          // Non-critical: the email went out, we just couldn't flag it.
          console.error("[Webhook] emailSentAt update failed", err);
        }
      } else {
        console.error(
          `[Webhook] course email FAILED for ${email} — session ${session.id}: ${sendResult.error}. ` +
            `Row is recorded; retry via POST /api/admin/resend-course-emails.`
        );
      }

      // 3. Server-side TikTok conversion (independent of the email).
      try {
        const amountCents = session.amount_total ?? (hasApp ? 2496 : 999);
        await ttqServerTrack("CompletePayment", {
          event_id: session.id,
          ...tiktokUserFromMeta(session.metadata),
          email,
          phone: session.customer_details?.phone || undefined,
          value: amountCents / 100,
          currency: (session.currency || "eur").toUpperCase(),
          // The guide keeps one product id, with or without the app as a gift:
          // the same as the browser event sent by /85motscoran/merci.
          contentId: hasApp && session.metadata.offer !== "guide_85" ? "course_plus_app" : "course_only",
          contentName: hasApp && session.metadata.offer !== "guide_85"
            ? "Le Pack + Application"
            : "Le Pack 85% des mots du Coran",
          contentCategory: "course",
        });
      } catch (err) {
        console.error("[Webhook] TikTok tracking failed", err);
      }

      // Return 200 no matter what — Stripe has done its job; our side
      // of things (DB row) is recorded. Any failures are logged above.
      return new NextResponse(null, { status: 200 });
    }

    if (!session?.metadata?.userId) {
      return new NextResponse("User ID is required", { status: 400 });
    }

    if (session.mode === "payment") {
      // One-time lifetime purchase — no Stripe subscription exists.
      const customerId = session.customer as string;
      const lifetimeEnd = new Date("2099-12-31T23:59:59Z");

      await db
        .insert(userSubscription)
        .values({
          userId: session.metadata.userId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: null,
          stripePriceId: null,
          stripeCurrentPeriodEnd: lifetimeEnd,
          isLifetime: true,
        })
        .onConflictDoUpdate({
          target: userSubscription.userId,
          set: {
            stripeCustomerId: customerId,
            stripeSubscriptionId: null,
            stripePriceId: null,
            stripeCurrentPeriodEnd: lifetimeEnd,
            isLifetime: true,
          },
        });
    } else {
      // Recurring subscription (trial / 3 months / 6 months / annual)
      const subscription = await stripe.subscriptions.retrieve(
        session.subscription as string
      );

      await upsertSubscriptionRow(session.metadata.userId, subscription);

      // Trial welcome email — only on fresh trial signups (status = trialing
      // and plan metadata flag set by trial-checkout.ts).
      const isTrialStart =
        subscription.status === "trialing" &&
        session.metadata.plan === "monthly_trial";
      if (isTrialStart) {
        const email =
          session.customer_details?.email || session.customer_email;
        const trialEndsAt = subscription.trial_end
          ? new Date(subscription.trial_end * 1000)
          : new Date(subscription.current_period_end * 1000);
        if (email) {
          try {
            await sendTrialWelcome({ email, trialEndsAt, locale: emailLocale(session.metadata?.locale, subscription.metadata?.locale, session.locale) });
          } catch (e) {
            console.error("[Webhook] sendTrialWelcome failed:", e);
          }

          // Server-side StartTrial — signals the conversion to TikTok
          // even if the user never hits a page with the client pixel.
          await ttqServerTrack("StartTrial", {
            event_id: session.id,
            ...tiktokUserFromMeta(session.metadata),
            email,
            value: 0,
            currency: (session.currency || "eur").toUpperCase(),
            contentId: "monthly_trial",
            contentName: "Quranlab Premium — Essai 7j",
            contentCategory: "subscription",
          });
        }
      }
    }
  }

  // --- 2. Recurring payment succeeded → extend period + "thanks" email ---
  if (event.type === "invoice.payment_succeeded") {
    const invoice = event.data.object as Stripe.Invoice;

    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(
        invoice.subscription as string
      );

      // Monthly support of the pixel stories site: each later month is recorded like a payment
      // (the first one was recorded with its Checkout session). No Quranlab access, e-mail or
      // ad event is tied to it.
      if (isDonationSubscription(subscription)) {
        const firstInvoice = (invoice as any).billing_reason === "subscription_create";
        if (!firstInvoice && (invoice.amount_paid ?? 0) > 0) {
          try {
            await recordDonation({ sessionId: invoice.id, amountCents: invoice.amount_paid, currency: invoice.currency ?? "eur", displayName: subscription.metadata.display_name ?? null, subscriptionId: subscription.id });
          } catch (err) {
            console.error("[Webhook] monthly donation not recorded", invoice.id, err);
            return new NextResponse("Donation not recorded", { status: 500 });
          }
        }
        return new NextResponse(null, { status: 200 });
      }

      await db.update(userSubscription).set({
        stripePriceId: subscription.items.data[0].price.id,
        stripeCurrentPeriodEnd: new Date(
          subscription.current_period_end * 1000,
        ),
      }).where(eq(userSubscription.stripeSubscriptionId, subscription.id));

      // Send "payment received" email ONLY for the first real charge (i.e.
      // the one right after a trial ends). Invoices during a trial are 0€
      // and shouldn't trigger this email; subsequent monthly renewals send
      // a receipt that Stripe already handles.
      const billingReason = (invoice as any).billing_reason as
        | string
        | undefined;
      const isFirstPostTrialCharge =
        billingReason === "subscription_cycle" &&
        (invoice.amount_paid ?? 0) > 0 &&
        subscription.status === "active";

      if (isFirstPostTrialCharge && invoice.customer_email) {
        try {
          await sendPaymentSucceeded({
            email: invoice.customer_email,
            amountCents: invoice.amount_paid,
            nextBillingAt: new Date(
              subscription.current_period_end * 1000
            ),
            locale: emailLocale(subscription.metadata?.locale),
          });
        } catch (e) {
          console.error("[Webhook] sendPaymentSucceeded failed:", e);
        }

        // Server-side Subscribe — the real revenue moment for the trial
        // funnel. This is what TikTok should optimise ads against.
        await ttqServerTrack("Subscribe", {
          event_id: invoice.id,
          email: invoice.customer_email,
          value: invoice.amount_paid / 100,
          currency: (invoice.currency || "eur").toUpperCase(),
          contentId: "monthly_trial",
          contentName: "Quranlab Premium — Abonnement mensuel",
          contentCategory: "subscription",
        });
      }
    }
  }

  // --- 3. Payment failed → mark expired + notify the user ---
  if (event.type === "invoice.payment_failed") {
    const invoice = event.data.object as Stripe.Invoice;

    if (invoice.subscription) {
      const failedSub = await stripe.subscriptions.retrieve(invoice.subscription as string).catch(() => null);
      // A failed month of a stories support: Stripe retries on its own schedule. It must never
      // trigger the Quranlab "payment failed" e-mail.
      if (isDonationSubscription(failedSub) || (invoice as any).subscription_details?.metadata?.productType === "donation") {
        return new NextResponse(null, { status: 200 });
      }

      // Revoke premium immediately on a failed charge attempt.
      await db.update(userSubscription).set({
        stripeCurrentPeriodEnd: ACCESS_REVOKED,
      }).where(eq(userSubscription.stripeSubscriptionId, invoice.subscription as string));

      if (invoice.customer_email && invoice.customer) {
        try {
          const portalUrl = await billingPortalUrlFor(
            invoice.customer as string
          );
          await sendPaymentFailed({
            email: invoice.customer_email,
            billingPortalUrl: portalUrl,
            locale: emailLocale(failedSub?.metadata?.locale),
          });
        } catch (e) {
          console.error("[Webhook] sendPaymentFailed failed:", e);
        }
      }
    }
  }

  // --- 3b. Trial ending soon (fires ~3 days before trial_end) ---
  if (event.type === "customer.subscription.trial_will_end") {
    const subscription = event.data.object as Stripe.Subscription;

    try {
      const customer = (await stripe.customers.retrieve(
        subscription.customer as string
      )) as Stripe.Customer;

      if (!customer.deleted && customer.email && subscription.trial_end) {
        const portalUrl = await billingPortalUrlFor(customer.id);
        await sendTrialEndingSoon({
          email: customer.email,
          trialEndsAt: new Date(subscription.trial_end * 1000),
          billingPortalUrl: portalUrl,
          locale: emailLocale(subscription.metadata?.locale),
        });
      }
    } catch (e) {
      console.error("[Webhook] sendTrialEndingSoon failed:", e);
    }
  }

  // --- 4. Subscription cancelled or expired → end access immediately ---
  if (
    event.type === "customer.subscription.deleted" ||
    event.type === "customer.subscription.updated"
  ) {
    const subscription = event.data.object as Stripe.Subscription;

    // Only act on non-active statuses (canceled, unpaid, past_due, incomplete_expired)
    if (subscription.status !== "active" && subscription.status !== "trialing") {
      await db.update(userSubscription).set({
        stripeCurrentPeriodEnd: ACCESS_REVOKED,
      }).where(eq(userSubscription.stripeSubscriptionId, subscription.id));
    }

    // If subscription is active (e.g. reactivated), update the period end
    if (subscription.status === "active") {
      await db.update(userSubscription).set({
        stripePriceId: subscription.items.data[0].price.id,
        stripeCurrentPeriodEnd: new Date(
          subscription.current_period_end * 1000,
        ),
      }).where(eq(userSubscription.stripeSubscriptionId, subscription.id));
    }
  }

  return new NextResponse(null, { status: 200 });
}
