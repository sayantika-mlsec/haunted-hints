/**
 * A small model of text width, in em. It is an estimate for label layout, not a
 * measurement. It has no DOM and no browser global.
 */

/** The widest an ideal-battery label line may be, in em: (2 × 100 − 16) ÷ 18 = 10.2, rounded down. */
export const IDEAL_MAX_EM = 10;

const SPACE_EM = 0.3;
const BASE_LETTER_EM = 0.75;
const VOWEL_SIGN_EM = 0.3;
const OTHER_EM = 0.6;

function isBengaliBaseLetter(code: number): boolean {
  return (
    (code >= 0x0985 && code <= 0x09b9) || code === 0x09ce || (code >= 0x09dc && code <= 0x09e1)
  );
}

function isBengaliVowelSign(code: number): boolean {
  return code >= 0x09be && code <= 0x09cc;
}

function isBengaliZeroWidth(code: number): boolean {
  // Candrabindu, anusvara, visarga, nukta and virama.
  return (code >= 0x0981 && code <= 0x0983) || code === 0x09bc || code === 0x09cd;
}

function charEm(char: string): number {
  if (char === " ") return SPACE_EM;
  const code = char.codePointAt(0) as number;
  if (isBengaliBaseLetter(code)) return BASE_LETTER_EM;
  if (isBengaliVowelSign(code)) return VOWEL_SIGN_EM;
  if (isBengaliZeroWidth(code)) return 0;
  return OTHER_EM;
}

/**
 * Width of a text in em. Space 0.3, Bengali base letter 0.75, Bengali vowel
 * sign 0.3, virama and marks 0, every other character 0.6.
 * Example: "Ideal battery" is 12 × 0.6 + 0.3 = 7.5.
 */
export function textEm(text: string): number {
  let total = 0;
  for (const char of text) total += charEm(char);
  return total;
}

/**
 * One line when the text fits in `maxEm` or has no space. Otherwise two lines,
 * split at the one space that makes the wider line as narrow as possible
 * (the first such space on a tie). Joining the lines with one space gives the text back.
 */
export function splitLabel(text: string, maxEm: number): string[] {
  if (textEm(text) <= maxEm) return [text];
  let bestAt = -1;
  let bestWidth = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== " ") continue;
    const wider = Math.max(textEm(text.slice(0, i)), textEm(text.slice(i + 1)));
    if (bestAt < 0 || wider < bestWidth) {
      bestAt = i;
      bestWidth = wider;
    }
  }
  if (bestAt < 0) return [text];
  return [text.slice(0, bestAt), text.slice(bestAt + 1)];
}
