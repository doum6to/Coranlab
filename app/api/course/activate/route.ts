import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import db from "@/db/drizzle";
import { coursePurchase } from "@/db/schema";
import { isLocale } from "@/lib/i18n/locales";
import { absoluteUrl } from "@/lib/utils";
import { auth } from "@/lib/supabase/server";
import { linkCoursePurchaseByToken } from "@/lib/link-purchase";

/**
 * GET /api/course/activate?token=xxx
 *
 * Entry point from the "Créer mon compte premium" CTA in the post-purchase
 * email. Looks up the course_purchase row, and redirects to the signup page
 * with the email and token pre-filled so signup can link the subscription.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  const lang = url.searchParams.get("lang");
  const inLang = isLocale(lang) ? `lang=${lang}` : "";

  if (!token) {
    return NextResponse.redirect(absoluteUrl(`/auth/signup${inLang && `?${inLang}`}`));
  }

  const purchase = await db.query.coursePurchase.findFirst({
    where: eq(coursePurchase.activationToken, token),
  });

  if (!purchase || !purchase.hasAppSubscription) {
    return NextResponse.redirect(absoluteUrl(`/auth/signup${inLang && `?${inLang}`}`));
  }

  // Already signed in (e.g. inside the app): attach the purchase to THIS
  // account, whatever its email, and go straight to the app.
  try {
    const { userId } = await auth();
    if (userId && (await linkCoursePurchaseByToken(userId, token))) {
      return NextResponse.redirect(absoluteUrl("/learn"));
    }
  } catch (e) {
    console.error("[course/activate] token claim failed:", e);
  }

  const signupUrl = absoluteUrl(
    `/auth/signup?email=${encodeURIComponent(purchase.email)}&course_token=${token}${inLang && `&${inLang}`}`
  );
  return NextResponse.redirect(signupUrl);
}
