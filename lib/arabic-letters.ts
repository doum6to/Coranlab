/**
 * An Arabic word cut into the letters a learner taps to rebuild it: each letter keeps its own
 * vowel marks, spaces and the tatweel are dropped, and a mark with no letter before it (the
 * vowel that opens an attached pronoun such as "ـِي") is dropped too.
 *
 * Used to make the letter tiles of the "rebuild the word" exercise AND to judge the answer:
 * both must cut a word the same way, or a right answer is refused.
 */
const DIACRITIC = /[ً-ٰٟۖ-ۭࣔ-ࣣ࣡-ࣿ]/;
const SKIPPED = /[\sـ​-‏]/;

export function splitArabicLetters(word: string): string[] {
  const letters: string[] = [];
  for (const char of word) {
    if (SKIPPED.test(char)) continue;
    if (DIACRITIC.test(char)) {
      if (letters.length > 0) letters[letters.length - 1] += char;
    } else {
      letters.push(char);
    }
  }
  return letters;
}

/** True when two spellings are the same word once cut into letters (ignores spaces, tatweel, a leading orphan mark). */
export function sameArabicWord(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return splitArabicLetters(a.normalize("NFC")).join("") === splitArabicLetters(b.normalize("NFC")).join("");
}
