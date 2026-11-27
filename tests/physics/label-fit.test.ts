import { describe, expect, test } from "vitest";
import { displayNumber, translate } from "skeleton";
import type { Language, State } from "skeleton";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
import { KEYS } from "../../apps/physics/src/keys";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { BATTERY_GIVEN_MAP } from "../../apps/physics/problems/battery-map";
import { buildPractiseCircuitModel } from "../../apps/physics/src/practise/practise-circuit-model";
import { layoutFor } from "../../apps/physics/src/circuit/layout";
import type { LabelSpot, Layout } from "../../apps/physics/src/circuit/layout";
import { IDEAL_MAX_EM, splitLabel, textEm } from "../../apps/physics/src/circuit/text-model";
import type { Arrangement } from "../../apps/physics/src/circuit/types";
import { computeExplore } from "../../apps/physics/src/explore/compute";
import { exploreCircuitModel } from "../../apps/physics/src/explore/circuits";
import type { ExploreData } from "../../apps/physics/src/explore/types";

// Label size and fit. jsdom has no layout, so these tests check the CSS text and the
// geometry model (layoutFor plus the text-width model). The real look of the text in the
// real fonts is a hand check.

const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const blocks = cssBlocks(css);

const LABEL_CLASSES = [
  "hh-bulb__label",
  "hh-circuit__battery-label",
  "hh-circuit__battery-voltage",
  "hh-circuit__ammeter-text",
  "hh-circuit__ammeter-symbol",
];

function declarationOf(selectorPart: string, property: string): string {
  for (const block of blocks) {
    if (!block.selector.split(",").some((s) => s.trim() === selectorPart)) continue;
    for (const [name, value] of declarationsOf(block.body)) {
      if (name === property) return value;
    }
  }
  throw new Error("no " + property + " declaration for " + selectorPart);
}

const FONT_SIZE = declarationOf(".hh-bulb__label", "font-size");
const BASE_UNITS = Number(FONT_SIZE.replace("rem", "")) * 16;

interface SizeStep {
  /** The container query text, for example "(width > 26.5rem)". */
  query: string;
  /** The Stage width in px above which this size applies. */
  aboveStage: number;
  /** The inner rule blocks of the @container block. */
  inner: ReturnType<typeof cssBlocks>;
  units: number;
}

/** The @container blocks of physics.css that step the label size, in order of width. */
const STEPS: SizeStep[] = blocks
  .filter((b) => /^@container \(width > [\d.]+rem\)$/.test(b.selector))
  .map((b) => {
    const inner = cssBlocks(b.body);
    const rule = inner.find((r) => r.selector.split(",").some((s) => s.trim() === ".hh-bulb__label"));
    const size = declarationsOf(rule?.body ?? "").find(([p]) => p === "font-size")?.[1] ?? "";
    const rem = Number(/>\s*([\d.]+)rem/.exec(b.selector)?.[1]);
    return { query: b.selector.slice("@container ".length), aboveStage: rem * 16, inner, units: Number(size.replace("rem", "")) * 16 };
  })
  .sort((a, b) => a.aboveStage - b.aboveStage);

/** The label size in viewBox units for a Stage that is `stage` px wide. */
function unitsForStage(stage: number): number {
  let units = BASE_UNITS;
  for (const step of STEPS) if (stage > step.aboveStage) units = step.units;
  return units;
}

/** The largest label size, used for the fit checks: a smaller size fits wherever a larger one does. */
const F_UNITS = Math.max(BASE_UNITS, ...STEPS.map((s) => s.units));

describe("text model", () => {
  test("hand-worked widths", () => {
    // "Ideal battery": 12 letters x 0.6 + 1 space x 0.3 = 7.2 + 0.3 = 7.5 em.
    expect(textEm("Ideal battery")).toBeCloseTo(7.5, 10);
    // "12 Ω": "1", "2", "Ω" are 3 x 0.6 = 1.8, plus a space 0.3 = 2.1 em.
    expect(textEm("12 Ω")).toBeCloseTo(2.1, 10);
    // "100 W": 4 x 0.6 = 2.4, plus a space 0.3 = 2.7 em.
    expect(textEm("100 W")).toBeCloseTo(2.7, 10);
    // Bengali ideal label: 8 base letters x 0.75 = 6.0, 3 vowel signs x 0.3 = 0.9,
    // virama 0, space 0.3, so 6.0 + 0.9 + 0.3 = 7.2 em.
    const bn = translate(PHYSICS_CONTENT.catalogues, KEYS.circuit.batteryIdeal, "bn");
    expect(textEm(bn)).toBeCloseTo(7.2, 10);
  });

  test("hand-worked splits", () => {
    // "Ideal" is 5 x 0.6 = 3.0 em and "battery" is 7 x 0.6 = 4.2 em. The wider line is 4.2.
    expect(splitLabel("Ideal battery", 5)).toEqual(["Ideal", "battery"]);
    // The whole text is 7.5 em, at most 10, so it stays on one line.
    expect(splitLabel("Ideal battery", IDEAL_MAX_EM)).toEqual(["Ideal battery"]);
  });
});

describe("label size in physics.css", () => {
  test("three label sizes: 18, 12.5 and 9 units, in rem with no px", () => {
    // Base: F_units = ceil(16 x 320 / 288) = ceil(5120 / 288) = ceil(17.78) = 18, so 18 / 16 = 1.125rem.
    expect(Math.ceil((16 * 320) / 288)).toBe(18);
    expect(FONT_SIZE).toBe("1.125rem");
    expect(BASE_UNITS).toBe(18);
    // Middle: 12.5 / 16 = 0.78125rem, used above a Stage of 420 + 4 = 424px = 26.5rem.
    // Large: 9 / 16 = 0.5625rem, used above a Stage of 600 + 4 = 604px = 37.75rem.
    expect(STEPS.map((s) => s.query)).toEqual(["(width > 26.5rem)", "(width > 37.75rem)"]);
    expect(STEPS.map((s) => s.aboveStage)).toEqual([424, 604]);
    expect(STEPS.map((s) => s.units)).toEqual([12.5, 9]);
    expect(F_UNITS).toBe(18);
    expect(css).not.toMatch(/font-size:\s*[\d.]+px/);
    expect(css).toContain("F_units = ceil(16 × 320 ÷ 288) = 18");
  });

  test("one shared declaration covers the five label classes at each of the three sizes", () => {
    const groups = [blocks, ...STEPS.map((s) => s.inner)];
    for (const group of groups) {
      const shared = group.filter((b) => {
        const parts = b.selector.split(",").map((s) => s.trim());
        return LABEL_CLASSES.every((c) => parts.includes("." + c));
      });
      expect(shared).toHaveLength(1);
      for (const name of LABEL_CLASSES) {
        const withSize = group.filter(
          (b) =>
            b.selector.split(",").some((s) => s.trim() === "." + name) &&
            declarationsOf(b.body).some(([p]) => p === "font-size"),
        );
        expect(withSize, name).toHaveLength(1);
      }
    }
  });

  test(".hh-circuit is border-box, fills its Stage and has no max-width; the Stage is a size container", () => {
    expect(declarationOf(".hh-circuit", "box-sizing")).toBe("border-box");
    expect(declarationOf(".hh-circuit", "width")).toBe("100%");
    for (const b of blocks.filter((x) => x.selector === ".hh-circuit")) {
      expect(declarationsOf(b.body).map(([p]) => p)).not.toContain("max-width");
    }
    expect(css).not.toContain("26rem");
    expect(declarationOf(".hh-shell__stage", "container-type")).toBe("inline-size");
  });

  test("the anchor classes set text-anchor", () => {
    expect(declarationOf(".hh-anchor--start", "text-anchor")).toBe("start");
    expect(declarationOf(".hh-anchor--middle", "text-anchor")).toBe("middle");
    expect(declarationOf(".hh-anchor--end", "text-anchor")).toBe("end");
  });
});

const VIEWBOX_WIDTH = layoutFor("series", 1, { idealLines: 1, ammeter: false }).width;

// The layout model (skeleton/shell.css and physics.css). The Shell is S = min(1152, w - 32) wide
// (72rem, or the window less 2rem). The body is a wrapping flex row, Stage basis 28rem = 448,
// Card basis 20rem = 320, gap 24, both growing equally. Both fit on one row when 448 + 24 + 320 = 792 <= S.
const STAGE_BASIS = 448;
const CARD_BASIS = 320;
const GAP = 24;

function shellWidth(w: number): number {
  return Math.min(1152, w - 32);
}

function twoColumns(w: number): boolean {
  return STAGE_BASIS + GAP + CARD_BASIS <= shellWidth(w);
}

/** Width of the Stage at viewport width w: all of S in one column, else its basis plus half the spare room. */
function stageWidth(w: number): number {
  const s = shellWidth(w);
  if (!twoColumns(w)) return s;
  return STAGE_BASIS + (s - GAP - STAGE_BASIS - CARD_BASIS) / 2;
}

/** Drawn width of the circuit at viewport width w: the Stage less the two 2px borders. */
function drawn(w: number): number {
  return stageWidth(w) - 4;
}

describe("label height on screen", () => {
  // Feature: physics-app, Property 15: Every circuit label is between 16 px and 24 px tall on screen
  // Validates: Requirements 16.14
  test(
    "Feature: physics-app, Property 15: Every circuit label is between 16 px and 24 px tall on screen",
    { timeout: 120_000 },
    () => {
      const px = (units: number, d: number): number => (units * d) / VIEWBOX_WIDTH;
      const sizeAt = (w: number): number => unitsForStage(stageWidth(w));

      // Hand-worked, the two ends. At w = 360: S = min(1152, 360 - 32) = 328, below 792 so one
      // column, Stage 328, drawn 328 - 4 = 324, base size 18 (328 is not above 424), and
      // 18 x 324 / 320 = 18.225px.
      expect(shellWidth(360)).toBe(328);
      expect(twoColumns(360)).toBe(false);
      expect(drawn(360)).toBe(324);
      expect(sizeAt(360)).toBe(18);
      expect(px(18, 324)).toBeCloseTo(18.225, 10);
      // At w = 1400: S = min(1152, 1368) = 1152, two columns, Stage 448 + (1152 - 24 - 768) / 2
      // = 448 + 180 = 628, drawn 624, large size 9 (628 > 604), and 9 x 624 / 320 = 17.55px.
      expect(shellWidth(1400)).toBe(1152);
      expect(twoColumns(1400)).toBe(true);
      expect(drawn(1400)).toBe(624);
      expect(sizeAt(1400)).toBe(9);
      expect(px(9, 624)).toBeCloseTo(17.55, 10);

      // Hand-worked, the widths where the size or the column layout changes (Stage = w - 32 in one
      // column, w / 2 + 36 in two columns, so drawn = w - 36 or w / 2 + 32):
      //  w = 456: drawn 420, size 18, 18 x 420 / 320 = 23.625.
      //  w = 457: drawn 421 (Stage 425 > 424), size 12.5, 12.5 x 421 / 320 = 16.4453125.
      //  w = 636: drawn 600, size 12.5, 12.5 x 600 / 320 = 23.4375.
      //  w = 637: drawn 601 (Stage 605 > 604), size 9, 9 x 601 / 320 = 16.903125.
      //  w = 823: S = 791 < 792, one column, drawn 787, size 9, 9 x 787 / 320 = 22.134375.
      //  w = 824: S = 792, two columns, Stage 448, drawn 444, size 12.5, 12.5 x 444 / 320 = 17.34375.
      //  w = 1136: S = 1104, Stage 448 + (1104 - 792) / 2 = 604, drawn 600, size 12.5, 23.4375.
      //  w = 1137: S = 1105, Stage 604.5, drawn 600.5, size 9, 9 x 600.5 / 320 = 16.8890625.
      const worked: Array<[number, number, number, number, boolean]> = [
        [456, 420, 18, 23.625, false],
        [457, 421, 12.5, 16.4453125, false],
        [636, 600, 12.5, 23.4375, false],
        [637, 601, 9, 16.903125, false],
        [823, 787, 9, 22.134375, false],
        [824, 444, 12.5, 17.34375, true],
        [1136, 600, 12.5, 23.4375, true],
        [1137, 600.5, 9, 16.8890625, true],
      ];
      for (const [w, d, units, height, columns] of worked) {
        expect(drawn(w), "drawn at " + String(w)).toBe(d);
        expect(sizeAt(w), "size at " + String(w)).toBe(units);
        expect(twoColumns(w), "columns at " + String(w)).toBe(columns);
        expect(px(units, d), "height at " + String(w)).toBeCloseTo(height, 10);
      }

      // Every width from 360 to 1400: labels are 16px to 24px, and the size or the columns change
      // at exactly the widths listed above (457, 637, 824 and 1137).
      let checked = 0;
      const changes: number[] = [];
      for (let w = 360; w <= 1400; w += 1) {
        const height = px(sizeAt(w), drawn(w));
        expect(height, "w = " + String(w)).toBeGreaterThanOrEqual(16);
        expect(height, "w = " + String(w)).toBeLessThanOrEqual(24);
        if (w > 360 && (sizeAt(w) !== sizeAt(w - 1) || twoColumns(w) !== twoColumns(w - 1))) changes.push(w);
        checked += 1;
      }
      expect(checked).toBe(1041);
      expect(changes).toEqual([457, 637, 824, 1137]);

      // The three sizes also keep their drawn widths in the stated bands: 288 to 420 at 18,
      // above 420 to 600 at 12.5, above 600 to 800 at 9, each 16px to 24px at both ends.
      for (let d = 288; d <= 800; d += 1) {
        const units = unitsForStage(d + 4);
        expect(units, "drawn " + String(d)).toBe(d <= 420 ? 18 : d <= 600 ? 12.5 : 9);
        expect(px(units, d), "drawn " + String(d)).toBeGreaterThanOrEqual(16);
        expect(px(units, d), "drawn " + String(d)).toBeLessThanOrEqual(24);
      }
      expect(px(18, 288)).toBeCloseTo(16.2, 10);
      expect(px(9, 800)).toBeCloseTo(22.5, 10);
    },
  );
});

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function overlaps(a: Box, b: Box): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

function inside(inner: Box, outer: Box): boolean {
  return inner.x0 >= outer.x0 && inner.x1 <= outer.x1 && inner.y0 >= outer.y0 && inner.y1 <= outer.y1;
}

function textBox(text: string, spot: LabelSpot): Box {
  const width = textEm(text) * F_UNITS;
  let x0 = spot.x;
  if (spot.anchor === "middle") x0 = spot.x - width / 2;
  if (spot.anchor === "end") x0 = spot.x - width;
  return { x0, y0: spot.y - 0.95 * F_UNITS, x1: x0 + width, y1: spot.y + 0.35 * F_UNITS };
}

function lt(language: Language, key: string): string {
  return translate(PHYSICS_CONTENT.catalogues, key, language);
}

interface LabelSets {
  bulb: string[];
  voltage: string[];
  reading: string[];
}

/** The real label strings of the practise circuits and of both explore sides of both Lessons. */
function realLabels(language: Language): LabelSets {
  const bulb = new Set<string>([lt(language, KEYS.circuit.unknownMarker), "12 Ω"]);
  const voltage = new Set<string>();
  const reading = new Set<string>();
  const decimalsFor = PHYSICS_CONTENT.decimalsFor;
  for (const lesson of Object.values(PHYSICS_CONTENT.lessons)) {
    for (const problem of lesson.problems) {
      const entry = PHYSICS_CONTENT.circuitTable[problem.id];
      if (entry === undefined) continue;
      for (const b of entry.bulbs) {
        if (b.kind !== "given") continue;
        const given = problem.givens.find((g) => g.id === b.givenId);
        if (given === undefined) continue;
        const number = displayNumber(given.value, decimalsFor(given.id));
        bulb.add(given.unit === null ? number : number + " " + given.unit);
      }
    }
  }
  for (const slot of ["l1", "l2"] as const) {
    const data = PHYSICS_CONTENT.lessons[slot].predict.data as ExploreData;
    const values = computeExplore(slot, data);
    for (const side of ["before", "after"] as const) {
      const model = exploreCircuitModel({ data, values, side, decimalsFor });
      for (const b of model.bulbs) if (b.label.kind === "text") bulb.add(b.label.text);
      if (model.ammeterText !== null) reading.add(model.ammeterText);
      if (model.batteryLabel !== null) voltage.add(model.batteryLabel);
    }
  }
  return { bulb: [...bulb], voltage: [...voltage], reading: [...reading] };
}

/** Returns a list of problems found for one drawing, empty when every label is clear. */
function overlapProblems(
  layout: Layout,
  input: { bulb: string; voltage: string; reading: string; ideal: string[]; ammeter: boolean },
): string[] {
  const problems: string[] = [];
  const view: Box = { x0: 0, y0: 0, x1: layout.width, y1: layout.height };
  const labels: { name: string; box: Box }[] = [];
  layout.bulbs.forEach((b, i) => labels.push({ name: "bulb " + String(i), box: textBox(input.bulb, b.label) }));
  labels.push({ name: "voltage", box: textBox(input.voltage, layout.battery.voltage) });
  input.ideal.forEach((line, i) => {
    const spot = layout.battery.idealLines[i];
    if (spot !== undefined) labels.push({ name: "ideal " + String(i), box: textBox(line, spot) });
  });
  if (input.ammeter) {
    labels.push({ name: "reading", box: textBox(input.reading, layout.ammeter.reading) });
  }

  const wires: Box[] = layout.wireSegments.map((s) => ({
    x0: Math.min(s.x1, s.x2) - 1,
    y0: Math.min(s.y1, s.y2) - 1,
    x1: Math.max(s.x1, s.x2) + 1,
    y1: Math.max(s.y1, s.y2) + 1,
  }));
  const b = layout.battery;
  const symbols: Box[] = [
    { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height },
    ...layout.bulbs.map((g) => ({ x0: g.cx - 36, y0: g.cy - 36, x1: g.cx + 36, y1: g.cy + 36 })),
  ];
  const a = layout.ammeter;
  const circle: Box = { x0: a.cx - a.r, y0: a.cy - a.r, x1: a.cx + a.r, y1: a.cy + a.r };
  if (input.ammeter) {
    symbols.push(circle);
    const letter = textBox("A", a.symbol);
    if (!inside(letter, circle)) problems.push("ammeter letter is outside its circle");
  }

  labels.forEach((label, i) => {
    if (!inside(label.box, view)) problems.push(label.name + " is outside the viewBox");
    wires.forEach((w, j) => {
      if (overlaps(label.box, w)) problems.push(label.name + " touches wire " + String(j));
    });
    symbols.forEach((s, j) => {
      if (overlaps(label.box, s)) problems.push(label.name + " touches symbol " + String(j));
    });
    for (let k = i + 1; k < labels.length; k += 1) {
      const other = labels[k];
      if (other !== undefined && overlaps(label.box, other.box)) {
        problems.push(label.name + " touches " + other.name);
      }
    }
  });
  return problems;
}

describe("label overlap", () => {
  // Feature: physics-app, Property 16: No label touches a wire, a symbol or another label
  // Validates: Requirements 16.15
  // jsdom has no layout, so this checks the model: the boxes come from layoutFor and the text
  // width model. The drawing scales uniformly, so overlap in drawing units does not depend on
  // the viewport width and is checked once per case. The real look in the real fonts is a hand
  // check. The largest label size (18 units) is used here: a smaller size fits wherever 18 fits.
  // Property 15 checks the sizes at every width from 360 to 1400.
  test(
    "Feature: physics-app, Property 16: No label touches a wire, a symbol or another label",
    { timeout: 120_000 },
    () => {
      // Hand-worked, series with one bulb, label "12 Ω" and a reading "2 A":
      // the bulb is at x 160, y 44. Its label is at baseline 102, so the box runs from
      // 102 - 17.1 = 84.9 to 102 + 6.3 = 108.3 and from 160 - 18.9 to 160 + 18.9 in x.
      // The bulb square ends at y 80, so 84.9 > 80 and they do not touch.
      const sample = layoutFor("series", 1, { idealLines: 1, ammeter: false });
      const box = textBox("12 Ω", sample.bulbs[0]!.label);
      expect(box.y0).toBeCloseTo(84.9, 10);
      expect(box.y1).toBeCloseTo(108.3, 10);
      expect(box.x0).toBeCloseTo(141.1, 10);
      expect(box.x1).toBeCloseTo(178.9, 10);

      let checked = 0;
      const failures: string[] = [];
      for (const language of ["en", "bn"] as const) {
        const sets = realLabels(language);
        const ideal = splitLabel(lt(language, KEYS.circuit.batteryIdeal), IDEAL_MAX_EM);
        const arrangements: [Arrangement, number[]][] = [
          ["single", [1]],
          ["series", [1, 2, 3]],
          ["parallel", [1, 2, 3]],
        ];
        for (const [arrangement, counts] of arrangements) {
          for (const count of counts) {
            for (const ammeter of [false, true]) {
              const layout = layoutFor(arrangement, count, { idealLines: ideal.length, ammeter });
              const readings = ammeter ? sets.reading : [""];
              for (const bulb of sets.bulb) {
                for (const voltage of sets.voltage) {
                  for (const reading of readings) {
                    const found = overlapProblems(layout, { bulb, voltage, reading, ideal, ammeter });
                    checked += 1;
                    for (const p of found) {
                      failures.push(
                        [language, arrangement, String(count), ammeter ? "ammeter" : "no ammeter", bulb, voltage, reading, p].join(" | "),
                      );
                    }
                  }
                }
              }
            }
          }
        }
      }
      expect(failures).toEqual([]);
      expect(checked).toBeGreaterThan(0);

      // A second ideal line moves the second line 25 lower and the viewBox 25 taller.
      const tall = layoutFor("series", 1, { idealLines: 2, ammeter: false });
      expect(tall.height).toBe(228 + 25);
      expect(overlapProblems(tall, { bulb: "12 Ω", voltage: "12 V", reading: "", ideal: ["Ideal", "battery"], ammeter: false })).toEqual([]);
    },
  );
});

/** A small seeded generator (mulberry32), so every run sees the same strings. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALPHABET = [..."abcxyzIDEAL0123456789Ω?."].concat(
  [..."আদরশবযটিাকগ"],
  ["\u09CD", "\u09BE", "\u09BF", "\u0982"],
);

describe("splitLabel", () => {
  // Feature: physics-app, Property 17: Splitting a label keeps its text
  // Validates: Requirements 16.15
  test(
    "Feature: physics-app, Property 17: Splitting a label keeps its text",
    { timeout: 120_000 },
    () => {
      const next = seeded(20240601);
      const pick = (n: number): number => Math.floor(next() * n);
      const texts: string[] = [];
      for (let i = 0; i < 200; i += 1) {
        const words: string[] = [];
        const wordCount = 1 + pick(5);
        for (let w = 0; w < wordCount; w += 1) {
          let word = "";
          const length = 1 + pick(6);
          for (let c = 0; c < length; c += 1) word += ALPHABET[pick(ALPHABET.length)] ?? "a";
          words.push(word);
        }
        texts.push(words.join(" "));
      }
      let checked = 0;
      for (const text of texts) {
        for (let maxEm = 1; maxEm <= 12; maxEm += 1) {
          const lines = splitLabel(text, maxEm);
          expect(lines.length).toBeGreaterThanOrEqual(1);
          expect(lines.length).toBeLessThanOrEqual(2);
          expect(lines.join(" ")).toBe(text);
          if (lines.length === 1 && text.includes(" ")) {
            expect(textEm(text)).toBeLessThanOrEqual(maxEm);
          }
          checked += 1;
        }
      }
      expect(checked).toBe(200 * 12);
    },
  );
});

describe("battery label in Practise", () => {
  // Feature: physics-app, Property 18: The battery label follows the map and never shows an answer
  // Validates: Requirements 16.11, 16.12, 16.13
  test(
    "Feature: physics-app, Property 18: The battery label follows the map and never shows an answer",
    { timeout: 120_000 },
    () => {
      // Hand-worked: power-1-s3 maps to power-1-g3 (6 V), so the label is "6 V". The power-1
      // answers are 6 W, 24 Ω and 1.5 W, and none equals (6, V). The three energy-1 Steps map
      // to null, so they have no label. 14 Steps x 2 Languages = 28 checks.
      const decimalsFor = PHYSICS_CONTENT.decimalsFor;
      const lessonList = Object.values(PHYSICS_CONTENT.lessons);
      const lesson = PHYSICS_CONTENT.lessons.l2;
      let checked = 0;
      let nullLabels = 0;
      for (const language of ["en", "bn"] as const) {
        for (const problem of lessonList.flatMap((l) => l.problems)) {
          const entry = PHYSICS_CONTENT.circuitTable[problem.id];
          if (entry === undefined) throw new Error("no circuit entry " + problem.id);
          const owner = lessonList.find((l) => l.problems.includes(problem));
          if (owner === undefined) throw new Error("no lesson for " + problem.id);
          problem.steps.forEach((step, stepIndex) => {
            const state: State = {
              language,
              phase: "practise",
              problemId: problem.id,
              stepId: step.id,
              stepIndex,
              hintLevel: 0,
              budgetRemaining: problem.budget,
              budget: problem.budget,
              answerState: "pending",
              feedback: null,
              stepStatus: problem.steps.map(() => "unresolved" as const),
            };
            const model = buildPractiseCircuitModel({ state, lesson: owner, table: PHYSICS_CONTENT.circuitTable, decimalsFor });
            const givenId = BATTERY_GIVEN_MAP[step.id];
            expect(givenId, step.id).not.toBeUndefined();
            if (givenId === null || givenId === undefined) {
              expect(model?.batteryLabel, step.id).toBeNull();
              nullLabels += 1;
            } else {
              const given = problem.givens.find((g) => g.id === givenId);
              expect(given, step.id + " maps to a Given_Value of its own Problem").not.toBeUndefined();
              if (given === undefined) return;
              expect(model?.batteryLabel, step.id).toBe(
                displayNumber(given.value, decimalsFor(given.id)) + " " + String(given.unit),
              );
              for (const other of problem.steps) {
                const same = other.answer.value === given.value && other.answer.unit === given.unit;
                expect(same, step.id + " battery pair equals the answer of " + other.id).toBe(false);
              }
            }
            checked += 1;
          });
        }
      }
      expect(checked).toBe(14 * 2);
      expect(nullLabels).toBe(3 * 2);
      expect(
        buildPractiseCircuitModel({
          state: {
            language: "en",
            phase: "practise",
            problemId: "power-1",
            stepId: "power-1-s3",
            stepIndex: 2,
            hintLevel: 0,
            budgetRemaining: 5,
            budget: 5,
            answerState: "pending",
            feedback: null,
            stepStatus: ["unresolved", "unresolved", "unresolved"],
          },
          lesson,
          table: PHYSICS_CONTENT.circuitTable,
          decimalsFor,
        })?.batteryLabel,
      ).toBe("6 V");
    },
  );
});
