"use server";

import { isAdminAuthed } from "@/lib/admin-auth";
import { reminderStats } from "@/lib/checkout-reminder";

export type ReminderStats = { sent: number; resumed: number; bought: number };

/** Admin: what the reminder of unfinished payments has done over the last 30 days. */
export async function getCheckoutReminderStats(): Promise<ReminderStats | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  return (await reminderStats()) ?? { error: "Lecture impossible." };
}
