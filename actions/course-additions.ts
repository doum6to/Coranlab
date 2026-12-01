"use server";

import { revalidatePath } from "next/cache";

import { isAdminAuthed } from "@/lib/admin-auth";
import db from "@/db/drizzle";
import { addNextLists, additionsStatus, type AdditionsStatus } from "@/lib/course-additions";
import { auditAll, type AuditReport } from "@/lib/exercise-audit";

export async function getCourseAdditionsStatus(): Promise<AdditionsStatus | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  try {
    return await additionsStatus();
  } catch (e) {
    console.error("[course-additions] status failed:", e);
    return { error: "Lecture impossible." };
  }
}

/** One step of the import: adds some of the missing lists and says how many are left. */
export async function addCourseLists(): Promise<{ added: string[]; remaining: number; rangesFixed: boolean } | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  try {
    const out = await addNextLists();
    revalidatePath("/learn");
    revalidatePath("/lecons");
    return out;
  } catch (e) {
    console.error("[course-additions] import failed:", e);
    return { error: "L'ajout a échoué. Rien n'a été créé à moitié : tu peux relancer." };
  }
}

/**
 * Checks every exercise of the live course as a learner gets it (see lib/exercise-audit.ts)
 * and returns what would block or mislead, grouped by kind. Reads only.
 */
export async function auditCourseExercises(): Promise<AuditReport | { error: string }> {
  if (!isAdminAuthed()) return { error: "Unauthorized" };
  try {
    const [rows, lessons] = await Promise.all([
      db.query.challenges.findMany({ with: { challengeOptions: true, lesson: { columns: { title: true } } } }),
      db.query.lessons.findMany({ columns: { id: true, title: true } }),
    ]);
    const withExercises = new Set(rows.map((r) => r.lessonId));
    return auditAll(rows.map((r) => ({ ...r, lessonTitle: r.lesson?.title })), lessons.filter((l) => !withExercises.has(l.id)).map((l) => l.title));
  } catch (e) {
    console.error("[exercise-audit] failed:", e);
    return { error: "Le contrôle n'a pas pu lire les exercices." };
  }
}
