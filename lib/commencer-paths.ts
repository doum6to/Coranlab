/** Address of the onboarding in each language. Everything that needs one, or all of them, reads it here. */
export const COMMENCER_PATHS = { fr: "/commencer", en: "/start", es: "/empezar" } as const;
export type CommencerLocale = keyof typeof COMMENCER_PATHS;
export const COMMENCER_PATH_LIST: string[] = Object.values(COMMENCER_PATHS);

export const asCommencerLocale = (v: unknown): CommencerLocale => (v === "en" || v === "es" ? v : "fr");
