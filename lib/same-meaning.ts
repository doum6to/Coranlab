/**
 * Whether two meanings shown to the learner are the same one (or overlap): "Sur" and
 * "Au-dessus / Sur", "Si" and "Si (hypothèse)". Kept apart from the vocabulary so the lesson
 * screen can use it without loading the whole word list.
 */
const SYNONYM_GROUPS: string[][] = [
  ["oui", "bien sûr / si"],
  ["comme", "pareil à / comme"],
];

const norm = (s: string) => s.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const segments = (s: string) =>
  norm(s)
    .split("/")
    .map((x) => x.trim())
    .filter(Boolean);

/** True when two labels denote the same meaning (or overlap). */
export function sameMeaning(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const na = norm(a), nb = norm(b);
  if (na === nb) return true;
  const sa = segments(a), sb = segments(b);
  if (sa.some((x) => sb.includes(x))) return true;
  return SYNONYM_GROUPS.some((g) => g.includes(na) && g.includes(nb));
}
