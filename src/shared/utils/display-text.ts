/**
 * Display-only capitalization of user-entered text. Stored data and edit inputs keep the
 * original value; these helpers only change what is rendered (never search, sort or requests).
 *
 * Rule shared by both formatters, decided word by word (words are split on whitespace):
 * - An "intentionally mixed" word, with an uppercase letter right after a lowercase letter
 *   ("CrossFit", "McDonald", "iPhone", "eBay"), is kept as typed.
 * - Every other word (ALL CAPS, all lowercase or Titlecase) is rewritten, so
 *   "plan MENSUAL", "PLAN MENSUAL" and "Plan Mensual" all read "Plan mensual".
 *
 * formatDisplayName: sentence case. Rewritten words are lowercased, the first cased letter of
 * the text is capitalized (unless it belongs to an intentionally mixed word: "iPhone 15"), and
 * the CANONICAL_DISPLAY_TERMS get their canonical form ("plan vip" -> "Plan VIP").
 * formatPersonName: each rewritten word is capitalized, particles lowercase between words.
 *
 * Edge-case decisions:
 * - Only an uppercase letter directly after a lowercase one marks a word as mixed, so
 *   "Pre-Entreno" -> "Pre-entreno" and "o'BRIEN" -> "O'Brien" are still rewritten.
 * - Letters glued to digits follow the casing of the rest of the word: "2X1" -> "2x1",
 *   "10KG" -> "10kg" (no unit spacing is added).
 * - No capital is added when a digit precedes the first cased letter: "3 MESES" -> "3 meses",
 *   "4ºC AGUA" -> "4ºc agua".
 * - Text without cased letters (digits, symbols, emoji) is returned unchanged.
 * - Input is NFC-normalized, so combining accents become single characters.
 * - Non-string input returns "" instead of throwing.
 */

const DISPLAY_LOCALE = "es-CO";

/** Acronyms and brands shown in their canonical form. Edit this list to add new terms. */
export const CANONICAL_DISPLAY_TERMS: readonly string[] = [
  "VIP",
  "TRX",
  "HIIT",
  "CrossFit",
  "BCAA",
  "EAA",
  "ZMA",
  "MCT",
  "CLA",
];

/** Spanish (and common foreign) name particles kept lowercase unless they start the name. */
const PERSON_NAME_PARTICLES = new Set(["de", "del", "la", "las", "los", "y", "e", "da", "van", "von"]);

const WHITESPACE_RUN = /\s+/g;
/** Only letters that have case (º, ª or CJK characters are skipped). */
const FIRST_CASED_LETTER = /[\p{Lu}\p{Ll}\p{Lt}]/u;
const ANY_DIGIT = /\p{N}/u;
/** Hyphen, apostrophes and the dot of initials start a new capitalized segment. */
const PERSON_WORD_SEPARATORS = /([-'’.])/;

function escapeRegularExpression(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const canonicalTermsByLowercase = new Map(
  CANONICAL_DISPLAY_TERMS.map((term) => [term.toLocaleLowerCase(DISPLAY_LOCALE), term]),
);

const canonicalTermPattern =
  CANONICAL_DISPLAY_TERMS.length === 0
    ? null
    : new RegExp(
        `(?<![\\p{L}\\p{N}])(${CANONICAL_DISPLAY_TERMS.map(escapeRegularExpression).join("|")})(?![\\p{L}\\p{N}])`,
        "giu",
      );

function normalizeWhitespace(text: unknown): string {
  if (typeof text !== "string") {
    return "";
  }

  return text.normalize("NFC").replace(WHITESPACE_RUN, " ").trim();
}

/** An uppercase letter right after a lowercase one: "CrossFit", "McDonald", "iPhone". */
const LOWERCASE_THEN_UPPERCASE = /\p{Ll}\p{Lu}/u;

/** True for words whose mixed case was typed on purpose and must be kept as is. */
function isIntentionallyMixedWord(word: string) {
  return LOWERCASE_THEN_UPPERCASE.test(word);
}

function capitalizeFirstLetter(text: string) {
  const match = FIRST_CASED_LETTER.exec(text);

  if (!match) {
    return text;
  }

  const letterIndex = match.index;
  const letter = match[0];

  // "3 meses", "10kg mancuerna": a leading quantity is not the start of a word to capitalize.
  if (ANY_DIGIT.test(text.slice(0, letterIndex))) {
    return text;
  }

  const uppercaseLetter = letter.toLocaleUpperCase(DISPLAY_LOCALE);

  // "ß" -> "SS", "ﬁ" -> "FI": expanding one letter into two would change the word.
  if (uppercaseLetter.length !== letter.length) {
    return text;
  }

  return text.slice(0, letterIndex) + uppercaseLetter + text.slice(letterIndex + letter.length);
}

function restoreCanonicalTerms(text: string) {
  if (!canonicalTermPattern) {
    return text;
  }

  return text.replace(
    canonicalTermPattern,
    (matchedTerm) =>
      canonicalTermsByLowercase.get(matchedTerm.toLocaleLowerCase(DISPLAY_LOCALE)) ?? matchedTerm,
  );
}

function lowercaseUnlessIntentionallyMixed(word: string) {
  return isIntentionallyMixedWord(word) ? word : word.toLocaleLowerCase(DISPLAY_LOCALE);
}

/** True when the first cased letter of the text sits inside an intentionally mixed word. */
function startsWithIntentionallyMixedWord(words: readonly string[]) {
  const firstCasedWord = words.find((word) => FIRST_CASED_LETTER.test(word));

  return firstCasedWord !== undefined && isIntentionallyMixedWord(firstCasedWord);
}

/** Names of plans, products, categories: sentence case plus canonical acronyms/brands. */
export function formatDisplayName(text: string | null | undefined): string {
  const words = normalizeWhitespace(text).split(" ");
  const lowercasedText = words.map(lowercaseUnlessIntentionallyMixed).join(" ");
  const sentenceCase = startsWithIntentionallyMixedWord(words)
    ? lowercasedText
    : capitalizeFirstLetter(lowercasedText);

  return restoreCanonicalTerms(sentenceCase);
}

function capitalizePersonWord(word: string) {
  return word
    .split(PERSON_WORD_SEPARATORS)
    .map((segment) => capitalizeFirstLetter(segment))
    .join("");
}

/** True for name particles such as "de", "la" or "los", in any case. */
export function isPersonNameParticle(word: string): boolean {
  return PERSON_NAME_PARTICLES.has(word.toLocaleLowerCase(DISPLAY_LOCALE));
}

/**
 * Names of customers and users: title case, with particles lowercase only between other words.
 * A particle that starts or ends the name is capitalized ("De la Hoz", "Pedro E", "Ana De").
 * A middle "E" without a dot is read as the conjunction ("Juan e Isabel"); write "E." for an
 * initial.
 */
export function formatPersonName(text: string | null | undefined): string {
  const words = normalizeWhitespace(text).split(" ");
  const lastWordIndex = words.length - 1;

  return words
    .map((word, wordIndex) => {
      const isInnerWord = wordIndex > 0 && wordIndex < lastWordIndex;

      if (isInnerWord && isPersonNameParticle(word)) {
        return word.toLocaleLowerCase(DISPLAY_LOCALE);
      }

      if (isIntentionallyMixedWord(word)) {
        return word;
      }

      return capitalizePersonWord(word.toLocaleLowerCase(DISPLAY_LOCALE));
    })
    .join(" ");
}
