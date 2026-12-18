"use server";

import { isAdminAuthed } from "@/lib/admin-auth";
import { tiktokServerConfigured, ttqServerTrack, type TikTokSendResult } from "@/lib/analytics/tiktok-server";

/** Whether the server can report sales to TikTok at all (the two settings are present). */
export async function getTikTokStatus(): Promise<{ configured: boolean } | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  return { configured: tiktokServerConfigured() };
}

/**
 * Sends one test purchase to TikTok with the code shown in Events Manager > Test events. A
 * test event appears there within seconds and is not counted as a sale. The code is
 * required: without it this would report a fake purchase.
 */
export async function sendTikTokTestEvent(testCode: string): Promise<TikTokSendResult | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  const code = (testCode || "").trim();
  if (!/^[A-Za-z0-9_-]{4,40}$/.test(code)) return { error: "Colle le code de test affiché par TikTok (par exemple TEST12345)." };
  return ttqServerTrack("CompletePayment", {
    testEventCode: code,
    event_id: `admin_test_${Date.now()}`,
    // A placeholder buyer, so the test looks like a real sale (which always carries the buyer's
    // e-mail) and TikTok does not warn about a missing one.
    email: "test@quranlab.app",
    value: 14.99,
    currency: "EUR",
    contentId: "commencer_lifetime",
    contentName: "Test depuis l'admin Quranlab",
    contentCategory: "course",
  });
}
