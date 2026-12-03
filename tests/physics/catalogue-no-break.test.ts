import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The Physics catalogues keep formulas and "number unit" pairs on one line by writing a
// non-breaking space (U+00A0, written \u00a0 in the JSON files). Only spaces change.
//
// Rules, as the catalogues follow them:
//  1. A number and its unit never break: the space between them is U+00A0.
//  2. A Symbol_Formula (letters, numbers, operators) of 15 characters or fewer, counted with
//     normal spaces, has U+00A0 for every space. "V = I × R" is V, space, =, space, I, space,
//     ×, space, R = 9 characters, 9 is not more than 15, so it never breaks.
//  3. A Symbol_Formula longer than 15 characters keeps a normal space just before each "=" sign
//     (a break may happen only there) and has U+00A0 for every other space.
//     "1 ÷ R = 1 ÷ R1 + 1 ÷ R2" is 23 characters, so only its space before "=" stays normal.
//  4. A Word_Formula (mostly words) keeps its normal spaces and may wrap.

const LANGUAGES = ["en", "bn"] as const;
type Lang = (typeof LANGUAGES)[number];
const NBSP = "\u00a0";

function readRaw(url: string): string {
  return readFileSync(fileURLToPath(new URL(url, import.meta.url)), "utf8");
}

interface Entry {
  text: string;
  review: string | null;
  shape: string[];
}

function parse(raw: string, lang: Lang): Map<string, Entry> {
  const json = JSON.parse(raw) as Record<string, unknown>;
  const out = new Map<string, Entry>();
  for (const [key, value] of Object.entries(json)) {
    if (typeof value === "string") {
      out.set(key, { text: value, review: null, shape: ["string"] });
      continue;
    }
    const obj = value as { text: string; review: string };
    out.set(key, { text: obj.text, review: obj.review, shape: Object.keys(obj) });
  }
  void lang;
  return out;
}

const NOW_RAW: Record<Lang, string> = {
  en: readRaw("../../apps/physics/i18n/en.json"),
  bn: readRaw("../../apps/physics/i18n/bn.json"),
};
const OLD_RAW: Record<Lang, string> = {
  en: readRaw("../fixtures/physics-catalogue-before-no-break/en.json"),
  bn: readRaw("../fixtures/physics-catalogue-before-no-break/bn.json"),
};
const NOW = { en: parse(NOW_RAW.en, "en"), bn: parse(NOW_RAW.bn, "bn") };
const OLD = { en: parse(OLD_RAW.en, "en"), bn: parse(OLD_RAW.bn, "bn") };

// Symbol formulas, as written with normal spaces. Same for both languages unless a language is named.
const SYMBOL: Record<string, string[]> = {
  "physics.l1.explain.2": ["V = I × R"],
  "physics.ohm-1-s1.hint2": ["V = I × R"],
  "physics.ohm-1-s1.hint3": ["R = V ÷ I = 9 ÷ 1.5"],
  "physics.ohm-1-s1.solution": ["R = V ÷ I = 9 V ÷ 1.5 A = 6 Ω"],
  "physics.ohm-1-s2.hint2": ["V = I × R"],
  "physics.ohm-1-s2.hint3": ["I = V ÷ R = 12 ÷ 6"],
  "physics.ohm-1-s2.solution": ["I = V ÷ R = 12 V ÷ 6 Ω = 2 A"],
  "physics.series-1-s1.hint2": ["R = R1 + R2"],
  "physics.series-1-s1.hint3": ["R = 4 + 8"],
  "physics.series-1-s1.solution": ["R = R1 + R2 = 4 Ω + 8 Ω = 12 Ω"],
  "physics.series-1-s2.hint2": ["V = I × R"],
  "physics.series-1-s2.hint3": ["I = V ÷ R"],
  "physics.series-1-s2.solution": ["I = V ÷ R = 12 V ÷ 12 Ω = 1 A"],
  "physics.series-1-s3.hint2": ["V = I × R"],
  "physics.series-1-s3.hint3": ["V = I × R"],
  "physics.series-1-s3.solution": ["V = I × R = 1 A × 8 Ω = 8 V"],
  "physics.parallel-1-s1.hint2": ["1 ÷ R = 1 ÷ R1 + 1 ÷ R2"],
  "physics.parallel-1-s1.hint3": ["1 ÷ R = 1 ÷ 6 + 1 ÷ 12"],
  "physics.parallel-1-s1.solution": ["1 ÷ R = 1 ÷ 6 + 1 ÷ 12 = 2 ÷ 12 + 1 ÷ 12 = 3 ÷ 12 = 1 ÷ 4", "R = 4 Ω"],
  "physics.parallel-1-s2.hint2": ["V = I × R"],
  "physics.parallel-1-s2.hint3": ["I = V ÷ R = 12 ÷ 4"],
  "physics.parallel-1-s2.solution": ["I = V ÷ R = 12 V ÷ 4 Ω = 3 A"],
  "physics.parallel-1-s3.hint2": ["V = I × R"],
  "physics.parallel-1-s3.hint3": ["I = V ÷ R"],
  "physics.parallel-1-s3.solution": ["I = V ÷ R = 12 V ÷ 12 Ω = 1 A"],
  "physics.power-1-s1.hint2": ["P = V × I"],
  "physics.power-1-s1.hint3": ["P = V × I = 12 × 0.5"],
  "physics.power-1-s1.solution": ["P = V × I = 12 V × 0.5 A = 6 W"],
  "physics.power-1-s2.hint2": ["V = I × R"],
  "physics.power-1-s2.hint3": ["R = V ÷ I = 12 ÷ 0.5"],
  "physics.power-1-s2.solution": ["R = V ÷ I = 12 V ÷ 0.5 A = 24 Ω"],
  "physics.power-1-s3.hint2": ["P = V² ÷ R"],
  "physics.power-1-s3.hint3": ["P = V² ÷ R = 6² ÷ 24 = 36 ÷ 24"],
  "physics.power-1-s3.solution": ["P = V² ÷ R = 6² ÷ 24 = 36 ÷ 24 = 1.5 W"],
  "physics.energy-1-s1.hint2": ["1 kW = 1000 W"],
  "physics.energy-1-s1.hint3": ["E = 100 ÷ 1000 × 5 = 0.1 × 5"],
  "physics.energy-1-s1.solution": ["E = P × t = (100 ÷ 1000) kW × 5 h = 0.5 kWh"],
  "physics.energy-1-s2.hint3": ["E = 0.5 × 30"],
  "physics.energy-1-s2.solution": ["E = 0.5 kWh × 30 = 15 kWh"],
};
const SYMBOL_BY_LANGUAGE: Record<Lang, Record<string, string[]>> = {
  en: {
    "physics.energy-1-s3.hint3": ["Cost = 15 × 8"],
    "physics.energy-1-s3.solution": ["Cost = 15 kWh × ₹8 per kWh = ₹120"],
  },
  bn: {
    "physics.energy-1-s3.hint3": ["খরচ = 15 × 8"],
    "physics.energy-1-s3.solution": ["খরচ = 15 kWh × ₹8 প্রতি kWh = ₹120"],
  },
};

// Word formulas: mostly words, so they keep normal spaces and may wrap.
const WORD: Record<Lang, Record<string, string[]>> = {
  en: {
    "physics.energy-1-s1.hint2": ["Energy = power × time"],
    "physics.energy-1-s2.hint2": ["Total energy = energy for one day × number of days"],
    "physics.energy-1-s3.hint2": ["Cost = energy in kWh × price per kWh"],
  },
  bn: {
    "physics.energy-1-s1.hint2": ["শক্তি = ক্ষমতা × সময়"],
    "physics.energy-1-s2.hint2": ["মোট শক্তি = একদিনের শক্তি × দিনের সংখ্যা"],
    "physics.energy-1-s3.hint2": ["খরচ = kWh-এ শক্তি × প্রতি kWh-এর দাম"],
  },
};

/** Rule 2 and rule 3: the formula as it must be written, from its text with normal spaces. */
function render(formula: string): string {
  if (formula.length <= 15) return formula.replace(/ /g, NBSP);
  return formula.replace(/ (?!=)/g, NBSP);
}

function symbolFormulas(lang: Lang, key: string): string[] {
  return [...(SYMBOL[key] ?? []), ...(SYMBOL_BY_LANGUAGE[lang][key] ?? [])];
}

function entryOf(lang: Lang, key: string): Entry {
  const entry = NOW[lang].get(key);
  if (entry === undefined) throw new Error(`missing ${lang} ${key}`);
  return entry;
}

// These 20 texts (17 misconception reasons and 3 hint 3 texts) were rewritten on purpose, so they
// no longer match the snapshot. They are skipped by the "gets the old text back" test only.
const REWRITTEN_ON_PURPOSE: readonly string[] = [
  ...[
    "ohm-1-s1-m1",
    "ohm-1-s1-m2",
    "ohm-1-s2-m1",
    "series-1-s1-m1",
    "series-1-s2-m1",
    "series-1-s3-m2",
    "parallel-1-s1-m2",
    "parallel-1-s2-m1",
    "power-1-s1-m1",
    "power-1-s2-m1",
    "power-1-s3-m1",
    "power-1-s3-m2",
    "energy-1-s1-m1",
    "energy-1-s1-m2",
    "energy-1-s2-m1",
    "energy-1-s3-m1",
    "energy-1-s3-m2",
  ].map((id) => `physics.${id}.reason`),
  "physics.series-1-s2.hint3",
  "physics.series-1-s3.hint3",
  "physics.parallel-1-s3.hint3",
];
describe("catalogue files: only spaces changed", () => {
  it("writes U+00A0 as the escape and never as the raw character, with no byte-order mark", () => {
    for (const lang of LANGUAGES) {
      expect(NOW_RAW[lang].includes(NBSP), `${lang} raw U+00A0`).toBe(false);
      expect(NOW_RAW[lang].charCodeAt(0), `${lang} BOM`).not.toBe(0xfeff);
      expect(NOW_RAW[lang].includes("\\u00a0"), `${lang} escape`).toBe(true);
    }
  });

  it("keeps the same keys in the same order, the same review marks and the same entry shape", () => {
    for (const lang of LANGUAGES) {
      // The two visible bulb-name keys and the lesson-switch label key were added after the snapshot; every other key keeps its place.
      const added = [
        "physics.circuit.bulb-name.first",
        "physics.circuit.bulb-name.second",
        "physics.header.lesson-switch-label",
      ];
      expect([...NOW[lang].keys()].filter((k) => !added.includes(k)), lang).toEqual([...OLD[lang].keys()]);
      for (const [key, before] of OLD[lang]) {
        const after = entryOf(lang, key);
        // The snapshot has Bengali as "needs-review"; the intended current mark is "reviewed" (English stays plain, null).
        expect(after.review, `${lang} ${key} review`).toBe(lang === "bn" ? "reviewed" : before.review);
        expect(after.shape, `${lang} ${key} shape`).toEqual(before.shape);
      }
    }
    // Bengali entries keep the { text, review } shape.
    for (const [key, entry] of NOW.bn) expect(entry.shape, key).toEqual(["text", "review"]);
  });

  it("reads each text with every U+00A0 as a normal space and gets the old text back", () => {
    // Hand-worked: "V\u00a0=\u00a0I\u00a0×\u00a0R" read with U+00A0 as a space is "V = I × R".
    let changed = 0;
    for (const lang of LANGUAGES) {
      for (const [key, before] of OLD[lang]) {
        if (REWRITTEN_ON_PURPOSE.includes(key)) continue;
        const after = entryOf(lang, key);
        expect(after.text.replace(/\u00a0/g, " "), `${lang} ${key}`).toBe(before.text);
        if (after.text !== before.text) changed += 1;
      }
    }
    // 41 keys hold a formula in both languages and 2 more hold one with a language-specific word,
    // so 2 × (41 + 2) = 86 texts changed. Five of those keys are rewritten on purpose and skipped
    // (parallel-1-s1-m2 and power-1-s3-m1 reasons, and 3 hint 3 texts, each in 2 languages): 86 - 10 = 76.
    expect(changed).toBe(76);
  });
});

describe("catalogue files: where U+00A0 stands", () => {
  it("writes each Symbol_Formula by the 15-character rule", () => {
    // Hand-worked: "R = 4 + 8" is 9 characters, so all 4 spaces are U+00A0.
    // "R = R1 + R2 = 4 Ω + 8 Ω = 12 Ω" is 30 characters, so the spaces before the two "=" signs stay normal.
    let checked = 0;
    for (const lang of LANGUAGES) {
      for (const key of new Set([...Object.keys(SYMBOL), ...Object.keys(SYMBOL_BY_LANGUAGE[lang])])) {
        const before = OLD[lang].get(key);
        const after = entryOf(lang, key);
        for (const formula of symbolFormulas(lang, key)) {
          const written = render(formula);
          expect(before?.text.includes(formula), `${lang} ${key} old text holds "${formula}"`).toBe(true);
          expect(after.text.includes(written), `${lang} ${key} "${formula}"`).toBe(true);
          if (formula.length <= 15) {
            expect(written.includes(" "), `${lang} ${key} "${formula}" never breaks`).toBe(false);
          } else {
            const pieces = written.split(" ");
            for (const piece of pieces.slice(1)) {
              expect(piece.startsWith("="), `${lang} ${key} "${formula}" breaks only before "="`).toBe(true);
            }
          }
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(80);
  });

  it("keeps each Word_Formula with normal spaces only, so it may wrap", () => {
    let checked = 0;
    for (const lang of LANGUAGES) {
      for (const [key, formulas] of Object.entries(WORD[lang])) {
        for (const formula of formulas) {
          expect(entryOf(lang, key).text.includes(formula), `${lang} ${key} "${formula}"`).toBe(true);
          expect(formula.includes(NBSP)).toBe(false);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(6);
  });

  it("holds no other U+00A0, no other formula operator and no other normal-space number and unit pair", () => {
    // Remove every listed formula; the rest of each text must hold none of: U+00A0, × ÷ + =,
    // or a number followed by a normal space and a unit (V, A, Ω, W, kW, kWh, h).
    for (const lang of LANGUAGES) {
      for (const [key, entry] of NOW[lang]) {
        let rest = entry.text;
        for (const formula of symbolFormulas(lang, key)) rest = rest.split(render(formula)).join("§");
        for (const formula of WORD[lang][key] ?? []) rest = rest.split(formula).join("§");
        expect(rest, `${lang} ${key}`).not.toMatch(/[\u00a0×÷+=]/);
        expect(rest, `${lang} ${key}`).not.toMatch(/[0-9] (?:V|A|Ω|W|kW|kWh|h)(?!\p{L})/u);
      }
    }
  });
});

describe("catalogue files: width of a piece that cannot break", () => {
  // Width model (the font cannot be measured here): 0.7em per non-space glyph, 0.3em per space, 16px.
  // A piece is the text between two normal spaces that holds a U+00A0.
  // Hand-worked: "V\u00a0=\u00a0I\u00a0×\u00a0R" has 5 glyphs and 4 spaces: 5 × 0.7 + 4 × 0.3 = 4.7em = 75.2px.
  // Card text width at 360px: 360 - 2 × 16 (shell side space) - 2 × 28 (Card padding) - 2 × 1 (border) = 270px.
  // Practise hint text column: about 160px.
  const widthPx = (piece: string): number => {
    const spaces = (piece.match(/\u00a0/g) ?? []).length;
    const glyphs = [...piece].length - spaces;
    return (glyphs * 0.7 + spaces * 0.3) * 16;
  };

  it("works out the model on the worked example", () => {
    expect(widthPx("V\u00a0=\u00a0I\u00a0×\u00a0R")).toBeCloseTo(75.2, 10);
  });

  it("keeps every piece within the 270px card, and lists the pieces wider than the 160px hint column", () => {
    // Hand-worked widest piece: "=\u00a0(100\u00a0÷\u00a01000)\u00a0kW\u00a0×\u00a05\u00a0h" has 16 glyphs and 7 spaces:
    // 16 × 0.7 + 7 × 0.3 = 11.2 + 2.1 = 13.3em = 212.8px. It is above 160 and below 270, so the
    // overflow-wrap fallback of the Practise card takes it.
    const wide: string[] = [];
    for (const lang of LANGUAGES) {
      for (const [key, entry] of NOW[lang]) {
        for (const piece of entry.text.split(" ")) {
          if (!piece.includes(NBSP)) continue;
          const px = widthPx(piece);
          expect(px, `${lang} ${key} "${piece}"`).toBeLessThanOrEqual(270);
          if (px > 160) wide.push(`${lang} ${key}`);
        }
      }
    }
    expect(wide.sort()).toEqual([
      "bn physics.energy-1-s1.solution",
      "bn physics.energy-1-s3.solution",
      "en physics.energy-1-s1.solution",
      "en physics.energy-1-s3.solution",
    ]);
  });
});
