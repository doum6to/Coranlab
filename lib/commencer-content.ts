import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";

import db from "@/db/drizzle";
import { appSetting } from "@/db/schema";
import { COMMENCER_EN } from "@/lib/commencer-en";
import { COMMENCER_ES } from "@/lib/commencer-es";
import type { CommencerLocale } from "@/lib/commencer-paths";
import { COMMENCER_KEY, mergeCommencerContent, type CommencerContent } from "@/lib/commencer-shared";

export * from "@/lib/commencer-shared";

/** Reads the /commencer content, falling back to defaults. Cached per request. */
export const getCommencerContent = cache(async (): Promise<CommencerContent> => {
  try {
    const row = await db.query.appSetting.findFirst({ where: eq(appSetting.key, COMMENCER_KEY) });
    if (!row?.value) return mergeCommencerContent(null);
    return mergeCommencerContent(JSON.parse(row.value));
  } catch (e) {
    console.error("[commencer] read failed, using defaults:", e);
    return mergeCommencerContent(null);
  }
});

/** The onboarding in a language: French is edited in the admin, English and Spanish are static. */
export const commencerContentFor = async (locale: CommencerLocale): Promise<CommencerContent> =>
  locale === "en" ? COMMENCER_EN : locale === "es" ? COMMENCER_ES : getCommencerContent();
