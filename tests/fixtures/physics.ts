// ---------------------------------------------------------------------------
// Grid fixtures for the physics tests. Every parameter is required, with no
// default value and no optional marker.
// ---------------------------------------------------------------------------

/** Fixed values used to enumerate inputs: ohm, volt and watt scale numbers. */
export const GRID: readonly number[] = [0.5, 1, 2, 3.3, 10, 47, 220, 1000];

/**
 * Every list of `values` with a length from `minLength` to `maxLength`
 * (inclusive), shorter lists first. Values may repeat within a list.
 */
export function lists<T>(minLength: number, maxLength: number, values: readonly T[]): T[][] {
  const out: T[][] = [];
  let level: T[][] = [[]];
  for (let length = 1; length <= maxLength; length++) {
    const next: T[][] = [];
    for (const prefix of level) {
      for (const value of values) next.push([...prefix, value]);
    }
    level = next;
    if (length >= minLength) out.push(...level);
  }
  if (minLength <= 0) out.unshift([]);
  return out;
}

/** Every ordering of the items in `list`, in a fixed order. */
export function permutations<T>(list: readonly T[]): T[][] {
  if (list.length <= 1) return [[...list]];
  const out: T[][] = [];
  list.forEach((item, index) => {
    const rest = [...list.slice(0, index), ...list.slice(index + 1)];
    for (const tail of permutations(rest)) out.push([item, ...tail]);
  });
  return out;
}

/**
 * `count` strings of 1 to 8 characters from `alphabet`, produced by a small
 * seeded generator (mulberry32). The same arguments always give the same list.
 */
export function seededStrings(seed: number, count: number, alphabet: string): string[] {
  let state = seed >>> 0;
  const nextUnit = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: string[] = [];
  for (let n = 0; n < count; n++) {
    const length = 1 + Math.floor(nextUnit() * 8);
    let text = "";
    for (let c = 0; c < length; c++) text += alphabet[Math.floor(nextUnit() * alphabet.length)] ?? "";
    out.push(text);
  }
  return out;
}
