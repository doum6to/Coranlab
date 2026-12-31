import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { COMMENCER_PATH_LIST } from "@/lib/commencer-paths";
import { HOME_PATHS, pickHomeLocale } from "@/lib/home-i18n";
import { isLocale, LOCALE_COOKIE_NAME } from "@/lib/i18n/locales";

export async function middleware(request: NextRequest) {
  // Visit tracking is anonymous by nature: it must reach its route without a session, and it
  // has no use for one. (It used to be sent to the login page for every visitor who was not
  // signed in, so only signed-in browsers were ever counted.)
  if (request.nextUrl.pathname === "/api/track") return NextResponse.next();
  // Home page in the visitor's language: French at "/", the others at /en and /es.
  if (request.nextUrl.pathname === "/") {
    const chosen = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
    const home = pickHomeLocale(isLocale(chosen) ? chosen : null, request.headers.get("accept-language"), request.headers.get("x-vercel-ip-country"));
    if (home !== "fr") {
      const url = request.nextUrl.clone(); // keeps the campaign parameters
      url.pathname = HOME_PATHS[home];
      return NextResponse.redirect(url);
    }
  }
  // Price test of the onboarding paywall: a visitor is put on one side once (see
  // lib/price-test.ts). Set on the request too, so the page of this very visit already knows it.
  const path = request.nextUrl.pathname;
  const onboarding = COMMENCER_PATH_LIST.includes(path) || path === "/en/commencer" || path === "/es/commencer";
  let assigned: string | null = null;
  if (onboarding && !request.cookies.get("ql_pv")) {
    assigned = Math.random() < 0.5 ? "A" : "B";
    request.cookies.set("ql_pv", assigned);
  }
  // Test of the first screen (lib/welcome-test.ts): drawn separately, so the two tests stay independent.
  let welcome: string | null = null;
  if (onboarding && !request.cookies.get("ql_wv")) {
    welcome = Math.random() < 0.5 ? "A" : "B";
    request.cookies.set("ql_wv", welcome);
  }
  // Account created from a page or an e-mail in a given language (?lang=): the app opens in it too.
  const lang = path === "/auth/signup" || path === "/auth/login" ? request.nextUrl.searchParams.get("lang") : null;
  const response = await updateSession(request);
  if (isLocale(lang)) response.cookies.set(LOCALE_COOKIE_NAME, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  if (assigned) response.cookies.set("ql_pv", assigned, { path: "/", maxAge: 60 * 60 * 24 * 90, sameSite: "lax" });
  if (welcome) response.cookies.set("ql_wv", welcome, { path: "/", maxAge: 60 * 60 * 24 * 90, sameSite: "lax" });
  return response;
}

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)","/" ,"/(api|trpc)(.*)"],
};
