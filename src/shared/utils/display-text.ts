/**
 * Display-only capitalization of user-entered text. Stored data and edit inputs keep the
 * original value; these helpers only change what is rendered.
 *
 * Rule shared by both formatters: only text written in a single case (ALL CAPS or all
 * lowercase) is rewritten. Text with mixed case was written on purpose ("CrossFit",
 * "Plan VIP", "McDonald") and is returned as is (whitespace collapsed).
 *
 * Edge-case decisions:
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

/** True when the text has cased letters and all of them share the same case. */
function isSingleCase(text: string) {
  const uppercase = text.toLocaleUpperCase(DISPLAY_LOCALE);
  const lowercase = text.toLocaleLowerCase(DISPLAY_LOCALE);

  if (uppercase === lowercase) {
    return false;
  }

  return text === uppercase || text === lowercase;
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

/** Names of plans, products, categories: sentence case plus canonical acronyms/brands. */
export function formatDisplayName(text: string | null | undefined): string {
  const normalized = normalizeWhitespace(text);

  if (!isSingleCase(normalized)) {
    return normalized;
  }

  const sentenceCase = capitalizeFirstLetter(normalized.toLocaleLowerCase(DISPLAY_LOCALE));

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
  const normalized = normalizeWhitespace(text);

  if (!isSingleCase(normalized)) {
    return normalized;
  }

  const words = normalized.toLocaleLowerCase(DISPLAY_LOCALE).split(" ");
  const lastWordIndex = words.length - 1;

  return words
    .map((word, wordIndex) => {
      const isInnerWord = wordIndex > 0 && wordIndex < lastWordIndex;

      return isInnerWord && PERSON_NAME_PARTICLES.has(word) ? word : capitalizePersonWord(word);
    })
    .join(" ");
}
