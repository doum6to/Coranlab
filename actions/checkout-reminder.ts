"use server";

import { isAdminAuthed } from "@/lib/admin-auth";
import { reminderStats, runCheckoutReminders, type ReminderStats } from "@/lib/checkout-reminder";

/** Admin: what the reminder of unfinished payments has done over the last 30 days. */
export async function getCheckoutReminderStats(): Promise<ReminderStats | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  return (await reminderStats()) ?? { error: "Lecture impossible." };
}

/** Admin: writes to the older payments that the daily run never reached. One batch; the card calls it until none is left. */
export async function sendMissedReminders(): Promise<ReminderStats | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  await runCheckoutReminders("admin", undefined, undefined, true);
  return (await reminderStats()) ?? { error: "Lecture impossible." };
}

/** Admin: sends now the reminders that are due, without waiting for the daily run. */
export async function sendCheckoutRemindersNow(): Promise<ReminderStats | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  await runCheckoutReminders("admin");
  return (await reminderStats()) ?? { error: "Lecture impossible." };
}
