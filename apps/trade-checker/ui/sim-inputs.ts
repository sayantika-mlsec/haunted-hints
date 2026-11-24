import { parseAnswer } from "skeleton";

/** Reads a count typed by the user. Bengali digits are converted inside parseAnswer. NaN when not a number. */
export function readCount(text: string): number {
  const result = parseAnswer(text);
  return result.ok ? result.value : Number.NaN;
}
