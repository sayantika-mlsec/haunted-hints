import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";
// The CSS text is read, because jsdom has no layout.
const uiText = readTextFile("../skeleton/src/ui/ui.css", import.meta.url);
const themeText = readTextFile("../skeleton/theme.css", import.meta.url);
const physicsText = readTextFile("../apps/physics/src/physics.css", import.meta.url);
const tradeText = readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const shared = cssBlocks(uiText);
const physics = cssBlocks(physicsText);
// Declarations of every shared rule whose selector is, or lists, the given selector. Later rules win.
function decl(selector: string): Map<string, string> {
  return inList(selector);
}
function inList(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of shared.filter((x) => x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}
function token(text: string, name: string): string {
  const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(text);
  if (m === null) throw new Error(`missing ${name}`);
  return m[1] as string;
}
function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}
function luminance(c: [number, number, number]): number {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: [number, number, number], b: [number, number, number]): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function mix(a: [number, number, number], b: [number, number, number], share: number): [number, number, number] {
  return a.map((v, i) => v * share + (b[i] as number) * (1 - share)) as [number, number, number];
}
const CORRECT = ".hh-result__correct";
const WORKED_STEP = ".hh-result .hh-revealed";
describe("result wrapper", () => {
  test("draws no border, background or padding", () => {
    const d = decl(".hh-result");
    expect(d.get("border")).toBe("0");
    expect(d.get("background")).toBe("none");
    expect(d.get("padding")).toBe("0");
  });
  test("the dashed inner box is gone from the shared and Physics styles", () => {
    expect(decl(".hh-revealed").get("border")).toBe("0");
    for (const b of shared.filter((x) => /hh-(result|revealed|worked)/.test(x.selector))) {
      expect(b.body, b.selector).not.toMatch(/dashed/);
    }
    for (const sel of [".hh-revealed", ".hh-worked", ".hh-result"]) {
      const body = physics.filter((b) => b.selector === sel).map((b) => b.body).join(";");
      expect(body, sel).not.toMatch(/dashed|border:|background:/);
    }
  });
});
describe("current answer box", () => {
  for (const [name, selector] of [["worked step", WORKED_STEP], ["Correct.", CORRECT]] as const) {
    test(`${name}: thin solid border, thick correct-colour bar as wide as the Note bar, tinted background`, () => {
      const d = inList(selector);
      expect(d.get("border")).toBe("var(--hh-border-thin, 1px) solid var(--hh-color-correct)");
      expect(d.get("border-inline-start")).toBe("calc(var(--hh-border-width) * 4) solid var(--hh-color-correct)");
      expect(decl(".hh-feedback__message").get("border-inline-start")).toContain("calc(var(--hh-border-width) * 4)");
      expect(d.get("background")).toBe("color-mix(in srgb, var(--hh-color-correct) 12%, var(--hh-color-surface))");
    });
    test(`${name}: wraps long text inside the box`, () => {
      const d = inList(selector);
      expect(d.get("overflow-wrap")).toBe("anywhere");
      expect(d.get("max-inline-size")).toBe("100%");
      expect(d.get("min-inline-size")).toBe("0");
    });
  }
  test("the worked step heading is larger, bold and correct-coloured, and wraps", () => {
    const d = decl(".hh-result .hh-revealed__marker");
    expect(d.get("font-size")).toBe("1.25rem");
    expect(d.get("font-weight")).toBe("bold");
    expect(d.get("color")).toBe("var(--hh-color-correct)");
    expect(d.get("display")).toBe("flex");
    const label = decl(".hh-result .hh-revealed__label");
    expect(label.get("color")).toBe("var(--hh-color-correct)");
    expect(label.get("font-weight")).toBe("bold");
  });
  test("the tick sits in a round mark: outlined for the worked step, filled for Correct.", () => {
    const mark = inList(".hh-result .hh-revealed__marker .hh-icon");
    expect(mark.get("border-radius")).toBe("50%");
    expect(mark.get("border")).toBe("var(--hh-border-width) solid var(--hh-color-correct)");
    expect(mark.get("inline-size")).toBe(mark.get("block-size"));
    expect(inList(".hh-result__correct .hh-icon").get("border-radius")).toBe("50%");
    const filled = decl(".hh-result__correct .hh-icon");
    expect(filled.get("background")).toBe("var(--hh-color-correct)");
    expect(filled.get("color")).toBe("var(--hh-color-background)");
  });
  test("the solution line is normal weight on its own line", () => {
    const d = decl(".hh-revealed__solution");
    expect(d.get("font-weight")).toBe("normal");
    expect(d.get("margin")).toBe("var(--hh-space-unit) 0");
    expect(physics.some((b) => b.selector === ".hh-revealed__solution" && /border-left/.test(b.body))).toBe(false);
  });
  test("Correct. differs from the worked step in layout: one compact row, larger bold text", () => {
    const d = decl(CORRECT);
    expect(d.get("display")).toBe("flex");
    expect(d.get("align-items")).toBe("center");
    expect(d.get("font-size")).toBe("1.25rem");
    expect(d.get("font-weight")).toBe("bold");
    expect(d.get("color")).toBe("var(--hh-color-correct)");
    expect(decl(".hh-result .hh-revealed__answer").get("display")).toBe("flex");
  });
});
describe("final answer row", () => {
  test("the label stays small", () => {
    const d = decl(".hh-result .hh-revealed__answer-label");
    expect(d.get("font-size")).toBe("0.875rem");
    expect(d.get("font-weight")).toBe("normal");
  });
  test("value and unit are 1.5rem bold dark text on a filled correct-colour chip", () => {
    const d = inList(".hh-result .hh-revealed__answer-value");
    expect(d.get("font-size")).toBe("1.5rem");
    expect(d.get("font-weight")).toBe("bold");
    expect(d.get("background")).toBe("var(--hh-color-correct)");
    expect(d.get("color")).toBe("var(--hh-color-background)");
    expect(inList(".hh-result .hh-revealed__answer-unit").get("background")).toBe("var(--hh-color-correct)");
  });
  test("the chip is not a button: no shadow, no pointer cursor, no border", () => {
    const d = inList(".hh-result .hh-revealed__answer-value");
    expect(d.get("box-shadow")).toBe("none");
    expect(d.get("cursor")).toBe("default");
    expect(d.get("border")).toBeUndefined();
  });
});
describe("worked steps list", () => {
  test("the list wrapper draws no box, so no box sits inside a box", () => {
    const d = decl(".hh-worked");
    expect(d.get("border")).toBe("0");
    expect(d.get("background")).toBe("none");
    expect(d.get("padding")).toBe("0");
    expect(d.get("overflow-wrap")).toBe("anywhere");
    expect(decl(".hh-worked ul").get("list-style")).toBe("none");
  });
  test("each step is its own box with the same border, bar, tint, marks and chip as the current worked step", () => {
    const step = inList(".hh-worked .hh-revealed");
    expect(step.get("border")).toBe(inList(WORKED_STEP).get("border"));
    expect(step.get("border-inline-start")).toBe(inList(WORKED_STEP).get("border-inline-start"));
    expect(step.get("background")).toBe(inList(WORKED_STEP).get("background"));
    expect(step.get("overflow-wrap")).toBe("anywhere");
    for (const sel of [
      ".hh-worked .hh-revealed__marker",
      ".hh-worked .hh-revealed__label",
      ".hh-worked .hh-revealed__marker .hh-icon",
      ".hh-worked .hh-revealed__answer-value",
      ".hh-worked .hh-revealed__answer-unit",
    ]) {
      expect(inList(sel).get("color") ?? inList(sel).get("border"), sel).toBeDefined();
    }
    expect(inList(".hh-worked .hh-revealed__marker").get("color")).toBe("var(--hh-color-correct)");
    expect(inList(".hh-worked .hh-revealed__marker .hh-icon").get("border-radius")).toBe("50%");
    expect(inList(".hh-worked .hh-revealed__answer-value").get("background")).toBe("var(--hh-color-correct)");
    expect(inList(".hh-worked .hh-revealed__answer-value").get("cursor")).toBe("default");
  });
  test("the steps are a little smaller than the current answer: heading 1.125rem, chip 1.25rem", () => {
    expect(decl(".hh-worked .hh-revealed__marker").get("font-size")).toBe("1.125rem");
    expect(inList(".hh-worked .hh-revealed__answer-value").get("font-size")).toBe("1.25rem");
    expect(decl(".hh-result .hh-revealed__marker").get("font-size")).toBe("1.25rem");
    expect(inList(".hh-result .hh-revealed__answer-value").get("font-size")).toBe("1.5rem");
  });
  test("the question stays in the box in the normal text colour", () => {
    expect(decl(".hh-worked .hh-revealed__prompt").get("color")).toBe("var(--hh-color-text)");
  });
  test("clear space between step boxes and no separator line", () => {
    const gap = decl(".hh-worked li + li");
    expect(gap.get("margin-top")).toBe("calc(var(--hh-space-unit) * 2)");
    for (const p of gap.keys()) expect(p).not.toMatch(/^border/);
    expect(gap.has("padding-top")).toBe(false);
  });
});
describe("tokens only", () => {
  const added = [
    ...[".hh-result", ".hh-revealed", ".hh-worked", ".hh-worked ul", ".hh-worked li + li", ".hh-worked .hh-revealed__prompt"].map((s) => decl(s)),
    inList(CORRECT),
    inList(WORKED_STEP),
    inList(".hh-result .hh-revealed__answer-value"),
    inList(".hh-result .hh-revealed__answer-unit"),
  ];
  test("no hex value and no letter-spacing in these rules", () => {
    for (const d of added) {
      for (const [p, v] of d) {
        expect(v, p).not.toMatch(/#[0-9a-fA-F]{3,8}/);
        expect(p).not.toBe("letter-spacing");
      }
    }
  });
});
describe("contrast", () => {
  for (const [app, text] of [["Physics", physicsText], ["Trade checker", tradeText]] as const) {
    test(`${app}: every text on the answer boxes and chips is at least 4.5 to 1`, () => {
      const background = channels(token(text, "--hh-color-background"));
      const surface = channels(token(text, "--hh-color-surface"));
      const body = channels(token(text, "--hh-color-text"));
      const muted = channels(token(text, "--hh-color-muted-text"));
      const correct = channels(token(themeText, "--hh-color-correct"));
      const tint = mix(correct, surface, 0.12);
      // Hand-worked for the shared tokens: correct #7ee0b5 on its 12% tint over #1c1530 is 8.56 to 1,
      // body text #ece6f5 on the tint 11.14, muted #b6a9cc on the tint 6.18, dark #120e1c on the chip 11.96.
      expect(ratio(correct, tint)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(body, tint)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(muted, tint)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(background, correct)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(body, surface)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(muted, surface)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(correct, tint)).toBeCloseTo(8.56, 1);
    });
  }
});
