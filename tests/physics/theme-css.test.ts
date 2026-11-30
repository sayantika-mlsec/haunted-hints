import { describe, expect, test } from "vitest";
import { contrastRatio, cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Text checks on apps/physics/src/physics.css (R6.6, R7.8-R7.11, R10, R11.4, R11.9).

const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
const blocks = cssBlocks(css);
const rootBlocks = blocks.filter((b) => b.selector === ".hh-root");
const rootDecls = new Map(declarationsOf(rootBlocks[0].body));

const THEME_PROPERTIES = [
  "--hh-color-background",
  "--hh-color-surface",
  "--hh-color-text",
  "--hh-color-muted-text",
  "--hh-color-primary",
  "--hh-color-on-primary",
  "--hh-color-secondary",
  "--hh-color-on-secondary",
  "--hh-color-border",
  "--hh-color-focus-ring",
  "--hh-font-family",
  "--hh-font-size-base",
  "--hh-space-unit",
  "--hh-radius",
  "--hh-border-width",
];

const EXTRA_PROPERTIES = [
  "--hh-physics-circuit-background",
  "--hh-physics-bulb-outline",
  "--hh-physics-bulb-glass-dark",
  "--hh-physics-bulb-glass-lit",
  "--hh-physics-bulb-glow",
];

const NAMED_COLOURS = [
  "black", "white", "red", "green", "blue", "yellow", "orange", "purple", "pink", "brown",
  "gray", "grey", "silver", "gold", "navy", "teal", "aqua", "cyan", "magenta", "lime",
  "maroon", "olive", "fuchsia", "indigo", "violet", "crimson", "coral", "salmon", "tan",
  "beige", "ivory", "khaki", "lavender", "turquoise", "tomato", "orchid", "plum", "azure",
];

const BENGALI_FAMILIES = ["Nirmala UI", "Noto Sans Bengali", "Vrinda", "Shonar Bangla", "Lohit Bengali"];
const GENERIC_FAMILIES = ["sans-serif", "serif", "system-ui", "monospace"];

const SHARED_CLASSES = [
  "hh-result",
  "hh-result__correct",
  "hh-revealed",
  "hh-revealed__marker",
  "hh-revealed__label",
  "hh-revealed__prompt",
  "hh-revealed__solution",
  "hh-revealed__answer",
  "hh-revealed__answer-label",
  "hh-revealed__answer-value",
  "hh-revealed__answer-unit",
  "hh-worked",
];

const APP_CLASSES = [
  "hh-circuit",
  "hh-circuit__wire",
  "hh-circuit__battery",
  "hh-circuit__battery-label",
  "hh-circuit__ammeter",
  "hh-bulb__glass",
  "hh-bulb__glow",
  "hh-bulb__filament",
  "hh-bulb__filament-half",
  "hh-bulb__ray",
  "hh-bulb__ray--outer",
  "hh-bulb__base",
  "hh-bulb__label",
  "hh-bulb--lit",
  "hh-bulb--bright",
  "hh-physics-title",
  "hh-physics-practise",
  "hh-physics-prediction",
  "hh-physics-prediction__option",
  "hh-physics-observe",
  "hh-physics-observe__region",
  "hh-physics-results",
  "hh-physics-result-line",
  "hh-physics-circuit-wrap",
];

function value(name: string): string {
  const v = rootDecls.get(name);
  if (v === undefined) throw new Error("missing " + name);
  return v;
}

function hasRule(className: string): boolean {
  const pattern = new RegExp("\\." + className + "(?![\\w-])");
  return blocks.some((b) => pattern.test(b.selector));
}

const FLICKER = "hh-bulb--flicker";

describe("physics.css theme", () => {
  test("one .hh-root block defines the fifteen shared and five extra properties", () => {
    expect(rootBlocks).toHaveLength(1);
    for (const name of [...THEME_PROPERTIES, ...EXTRA_PROPERTIES]) {
      expect(rootDecls.has(name), name).toBe(true);
    }
  });

  test("colour properties are six-digit hex", () => {
    const colours = THEME_PROPERTIES.filter((n) => n.startsWith("--hh-color-")).concat(EXTRA_PROPERTIES);
    for (const name of colours) {
      expect(value(name), name).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  test("contrast: text pairs at least 4.5, border, focus ring and outline at least 3", () => {
    const bg = value("--hh-color-background");
    const surface = value("--hh-color-surface");
    const text = value("--hh-color-text");
    const muted = value("--hh-color-muted-text");
    // Black on white is (1 + 0.05) ÷ (0 + 0.05) = 21.
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 10);
    const atLeast45: Array<[string, string, string]> = [
      ["text on background", text, bg],
      ["on-primary on primary", value("--hh-color-on-primary"), value("--hh-color-primary")],
      ["on-secondary on secondary", value("--hh-color-on-secondary"), value("--hh-color-secondary")],
      ["muted text on background", muted, bg],
      ["text on surface", text, surface],
      ["muted text on surface", muted, surface],
    ];
    for (const [label, fg, back] of atLeast45) {
      expect(contrastRatio(fg, back), label).toBeGreaterThanOrEqual(4.5);
    }
    const atLeast3: Array<[string, string, string]> = [
      ["border on background", value("--hh-color-border"), bg],
      ["border on surface", value("--hh-color-border"), surface],
      ["focus ring on background", value("--hh-color-focus-ring"), bg],
      ["focus ring on surface", value("--hh-color-focus-ring"), surface],
      ["bulb outline on circuit background", value("--hh-physics-bulb-outline"), value("--hh-physics-circuit-background")],
    ];
    for (const [label, fg, back] of atLeast3) {
      expect(contrastRatio(fg, back), label).toBeGreaterThanOrEqual(3);
    }
  });

  test("no literal colour outside .hh-root", () => {
    const others = blocks.filter((b) => b.selector !== ".hh-root" && !b.selector.startsWith("@keyframes"));
    expect(others.length).toBeGreaterThan(0);
    for (const b of others) {
      for (const [prop, val] of declarationsOf(b.body)) {
        const rest = val.replace(/var\([^)]*\)/g, "");
        expect(rest, `${b.selector}: ${prop}`).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
        for (const word of rest.toLowerCase().match(/[a-z]+/g) ?? []) {
          expect(NAMED_COLOURS, `${b.selector}: ${prop}`).not.toContain(word);
        }
      }
    }
  });

  test("font stack has a Bengali-capable family and ends in a generic family", () => {
    const families = value("--hh-font-family")
      .split(",")
      .map((f) => f.trim().replace(/^"|"$/g, ""));
    expect(families.some((f) => BENGALI_FAMILIES.includes(f))).toBe(true);
    expect(GENERIC_FAMILIES).toContain(families[families.length - 1]);
  });

  test("no @font-face, @import, url( or web address", () => {
    expect(stripped).not.toMatch(/@font-face|@import|url\(/i);
    expect(css).not.toMatch(/https?:\/\//i);
  });

  test("border width is at least 2px", () => {
    const m = /^(\d+(?:\.\d+)?)px$/.exec(value("--hh-border-width"));
    expect(m).not.toBeNull();
    expect(Number(m?.[1])).toBeGreaterThanOrEqual(2);
  });

  test("no px in any font-size", () => {
    for (const b of blocks) {
      for (const [prop, val] of declarationsOf(b.body)) {
        if (prop === "font-size") expect(val, b.selector).not.toMatch(/px/);
      }
    }
  });

  test("circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px", () => {
    // Base 32 units (2rem), above a 480px Stage 22 units (1.375rem), above 698px 15 units (0.9375rem).
    const labelUnits = (body: string): number => {
      const d = declarationsOf(body).find(([p]) => p === "font-size");
      return Number((d?.[1] ?? "").replace("rem", "")) * 16;
    };
    const base = blocks.find((b) => b.selector.split(",").some((s) => s.trim() === ".hh-bulb__label"));
    expect(labelUnits(base?.body ?? "")).toBe(32);
    const steps = blocks
      .filter((b) => /^@container \(width > [\d.]+rem\)$/.test(b.selector))
      .map((b) => ({
        above: Number(/>\s*([\d.]+)rem/.exec(b.selector)?.[1]) * 16,
        units: labelUnits(cssBlocks(b.body)[0]?.body ?? ""),
      }))
      .sort((a, b) => a.above - b.above);
    expect(steps).toEqual([
      { above: 480, units: 22 },
      { above: 698, units: 15 },
    ]);
    expect(css).not.toContain("26rem");
    expect(new Map(declarationsOf(blocks.find((b) => b.selector === ".hh-shell__stage")?.body ?? "")).get("container-type")).toBe("inline-size");
    // Stage width: S = min(1376, w - 32) up to w = 640, min(1376, w - 64) above; one column below
    // S = 1004 (560 + 24 + 420), else 560 + (S - 1004) / 2.
    // The circuit has no border, so label height = units x Stage / 640. Example, w = 360: S 328, Stage 328,
    // 32 x 328 / 640 = 16.4. Example, w = 1400: S 1336, Stage 560 + 166 = 726, 15 x 726 / 640 = 17.015625.
    // Example, w = 512: Stage 480 (not above 480), 32 x 480 / 640 = 24. w = 763: Stage 699, 15 x 699 / 640 = 16.3828125.
    for (let w = 360; w <= 1400; w += 1) {
      const s = Math.min(1376, w - (w <= 640 ? 32 : 64));
      const stage = s < 1004 ? s : 560 + (s - 1004) / 2;
      let units = 32;
      for (const step of steps) if (stage > step.above) units = step.units;
      const height = (units * stage) / 640;
      expect(height, "w = " + String(w)).toBeGreaterThanOrEqual(16);
      expect(height, "w = " + String(w)).toBeLessThanOrEqual(24);
    }
  });

  test("sizes outside .hh-root use rem, em or the space unit", () => {
    // Allowed exceptions: the focus ring (3px) and the dasharray, which is unitless.
    for (const b of blocks.filter((x) => x.selector !== ".hh-root" && !x.selector.includes(":focus-visible"))) {
      for (const [prop, val] of declarationsOf(b.body)) {
        const rest = val.replace(/var\([^)]*\)/g, "");
        expect(rest, `${b.selector}: ${prop}`).not.toMatch(/\d\s*px\b/);
      }
    }
  });
});

describe("physics.css focus", () => {
  test("no outline removal without a replacement", () => {
    expect(stripped).not.toMatch(/outline\s*:\s*(none|0)\b/);
  });

  test("radio inputs have a focus ring of at least 2px with an offset of at least 2px", () => {
    const rule = blocks.filter((b) => b.selector === '.hh-root input[type="radio"]:focus-visible');
    expect(rule).toHaveLength(1);
    const d = new Map(declarationsOf(rule[0].body));
    const outline = /^(\d+(?:\.\d+)?)px solid var\(--hh-color-focus-ring\)$/.exec(d.get("outline") ?? "");
    const offset = /^(\d+(?:\.\d+)?)px$/.exec(d.get("outline-offset") ?? "");
    expect(outline).not.toBeNull();
    expect(offset).not.toBeNull();
    expect(Number(outline?.[1])).toBeGreaterThanOrEqual(2);
    expect(Number(offset?.[1])).toBeGreaterThanOrEqual(2);
  });
});

describe("physics.css flicker", () => {
  const flickerBlocks = blocks.filter((b) => b.selector.includes(FLICKER) && b.media === null);
  const animated = flickerBlocks.find((b) => declarationsOf(b.body).some(([p]) => p === "animation-name"));

  test("duration, count and delay stay within the limits", () => {
    expect(animated).toBeDefined();
    const d = new Map(declarationsOf(animated?.body ?? ""));
    const duration = /^(\d+(?:\.\d+)?)s$/.exec(d.get("animation-duration") ?? "");
    const delay = /^(\d+(?:\.\d+)?)s$/.exec(d.get("animation-delay") ?? "");
    const count = d.get("animation-iteration-count") ?? "";
    expect(count).not.toMatch(/infinite/);
    expect(count).toMatch(/^\d+$/);
    expect(duration).not.toBeNull();
    expect(delay).not.toBeNull();
    const seconds = Number(duration?.[1]);
    const total = seconds * Number(count) + Number(delay?.[1]);
    expect(seconds).toBeGreaterThanOrEqual(0.34);
    // 0.4 × 6 + 0 = 2.4, at most 3.
    expect(total).toBeLessThanOrEqual(3);
    expect(total).toBeCloseTo(2.4, 10);
    expect(stripped).not.toMatch(/infinite/);
  });

  test("the reduced-motion block turns the flicker animation off", () => {
    const reduced = blocks.filter((b) => b.media !== null && /prefers-reduced-motion\s*:\s*reduce/.test(b.media));
    const rule = reduced.find((b) => b.selector.includes(FLICKER));
    expect(rule).toBeDefined();
    const d = new Map(declarationsOf(rule?.body ?? ""));
    expect(d.get("animation")).toBe("none");
  });

  test("animation only on flicker selectors, no transition, one @keyframes", () => {
    for (const b of blocks.filter((x) => !x.selector.startsWith("@keyframes"))) {
      const hasAnimation = declarationsOf(b.body).some(([p]) => p.startsWith("animation"));
      if (hasAnimation) expect(b.selector).toContain(FLICKER);
    }
    expect(stripped).not.toMatch(/transition/);
    expect(stripped.match(/@keyframes/g) ?? []).toHaveLength(1);
    expect(stripped).toMatch(/@keyframes hh-flicker/);
  });

  test("the glow has base opacity 0, and the flicker glass is dashed", () => {
    const glow = blocks.find((b) => b.selector === ".hh-bulb__glow");
    expect(new Map(declarationsOf(glow?.body ?? "")).get("opacity")).toBe("0");
    const glass = blocks.find((b) => b.selector === ".hh-bulb--flicker .hh-bulb__glass");
    expect(new Map(declarationsOf(glass?.body ?? "")).has("stroke-dasharray")).toBe(true);
  });
});

describe("physics.css answer row", () => {
  test("the .hh-root .hh-form rule sets align-items to flex-end and nothing else", () => {
    const rule = blocks.filter((b) => b.selector === ".hh-root .hh-form");
    expect(rule).toHaveLength(1);
    expect(declarationsOf(rule[0].body)).toEqual([["align-items", "flex-end"]]);
  });
});

describe("physics.css classes", () => {
  test("every shared and app class has a rule", () => {
    for (const name of [...SHARED_CLASSES, ...APP_CLASSES]) {
      expect(hasRule(name), name).toBe(true);
    }
    expect(hasRule("hh-bulb--flicker")).toBe(true);
  });

  test("text classes are never hidden and add no generated content", () => {
    const text = SHARED_CLASSES.concat(["hh-physics-result-line", "hh-bulb__label", "hh-circuit__battery-label"]);
    for (const name of text) {
      const pattern = new RegExp("\\." + name + "(?![\\w-])");
      for (const b of blocks.filter((x) => pattern.test(x.selector))) {
        for (const [prop, val] of declarationsOf(b.body)) {
          expect(prop, `${name}`).not.toBe("content");
          if (prop === "display") expect(val, name).not.toBe("none");
          if (prop === "visibility") expect(val, name).not.toBe("hidden");
        }
      }
    }
  });
});

describe("physics.css bulb looks [static]", () => {
  const NEW_COLOURS = [
    "--hh-physics-bulb-outline-dim",
    "--hh-physics-bulb-glass-off",
    "--hh-physics-bulb-glow-lit",
  ];

  test("the three new colours exist on .hh-root as six-digit hex", () => {
    for (const name of NEW_COLOURS) {
      expect(value(name), name).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  test("contrast of at least 3 for the three pairs that carry information", () => {
    const background = value("--hh-physics-circuit-background");
    // Hand-worked (sRGB relative luminance, ratio = (L1 + 0.05) / (L2 + 0.05)):
    //   dim outline #8a7aa3 on #0f0b16: (0.220 + 0.05) / (0.004 + 0.05) = 5.0
    //   dim outline on glass off #231a33: (0.220 + 0.05) / (0.013 + 0.05) = 4.3
    //   glow lit #ffb347 on #0f0b16: (0.540 + 0.05) / (0.004 + 0.05) = 10.9
    expect(contrastRatio(value("--hh-physics-bulb-outline-dim"), background)).toBeGreaterThanOrEqual(3);
    expect(
      contrastRatio(value("--hh-physics-bulb-outline-dim"), value("--hh-physics-bulb-glass-off")),
    ).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(value("--hh-physics-bulb-glow-lit"), background)).toBeGreaterThanOrEqual(3);
  });

  test("a lit bulb has a visible glow, and the dark bulb has its own rules", () => {
    const glow = blocks.find((b) => b.selector === ".hh-bulb--lit .hh-bulb__glow");
    expect(glow).toBeDefined();
    expect(Number(new Map(declarationsOf(glow?.body ?? "")).get("opacity"))).toBeGreaterThan(0);
    const dark = blocks.filter((b) => b.selector.includes(".hh-bulb--dark"));
    expect(dark.length).toBeGreaterThanOrEqual(3);
    expect(dark.some((b) => b.selector === ".hh-bulb--dark .hh-bulb__glass")).toBe(true);
    expect(dark.some((b) => b.selector.includes(".hh-bulb--dark .hh-bulb__filament"))).toBe(true);
    expect(dark.some((b) => b.selector === ".hh-bulb--dark .hh-bulb__base")).toBe(true);
  });

  test("the flicker numbers and the reduced-motion block are unchanged", () => {
    const animated = blocks.find(
      (b) => b.selector.includes(FLICKER) && declarationsOf(b.body).some(([p]) => p === "animation-name"),
    );
    const d = new Map(declarationsOf(animated?.body ?? ""));
    expect(d.get("animation-duration")).toBe("0.4s");
    expect(d.get("animation-iteration-count")).toBe("6");
    expect(d.get("animation-delay")).toBe("0s");
    const reduced = blocks.find(
      (b) => b.media !== null && /prefers-reduced-motion\s*:\s*reduce/.test(b.media) && b.selector.includes(FLICKER),
    );
    expect(new Map(declarationsOf(reduced?.body ?? "")).get("animation")).toBe("none");
    expect(stripped.match(/@keyframes/g) ?? []).toHaveLength(1);
    expect(stripped).not.toMatch(/transition/);
  });
});

describe("physics.css bright glow [static]", () => {
  test("the bright glow opacity is higher than the lit glow opacity, and both are above 0", () => {
    const opacityOf = (selector: string): number => {
      const block = blocks.find((b) => b.selector === selector);
      expect(block, selector).toBeDefined();
      return Number(new Map(declarationsOf(block?.body ?? "")).get("opacity"));
    };
    const lit = opacityOf(".hh-bulb--lit .hh-bulb__glow");
    const bright = opacityOf(".hh-bulb--bright .hh-bulb__glow");
    expect(lit).toBeGreaterThan(0);
    expect(bright).toBeGreaterThan(lit);
    expect(lit).toBe(0.2);
    expect(bright).toBe(0.4);
  });
});

describe("physics.css assumption note [static]", () => {
  const EXPLORE_NOTE = ".hh-physics-explore .hh-screen__text:nth-of-type(-n + 2)";
  const PRACTISE_NOTE = ".hh-physics-practise .hh-practise > h3:nth-of-type(1) + ul";
  const find = (selector: string) => blocks.filter((b) => b.selector === selector);

  test("the explore and practise note rules exist", () => {
    expect(find(".hh-physics-explore .hh-screen")).toHaveLength(1);
    const slot = find(".hh-physics-explore .hh-slot");
    expect(slot).toHaveLength(1);
    expect(new Map(declarationsOf(slot[0].body)).get("display")).toBe("contents");
    const circuit = find(".hh-physics-explore .hh-slot > .hh-circuit");
    expect(new Map(declarationsOf(circuit[0].body)).get("order")).toBe("1");
    const note = find(EXPLORE_NOTE);
    expect(note).toHaveLength(1);
    const noteDecls = new Map(declarationsOf(note[0].body));
    expect(noteDecls.get("order")).toBe("2");
    expect(noteDecls.get("font-size")).toBe("0.875rem");
    expect(noteDecls.get("background")).toBe("var(--hh-physics-note-background)");
    expect(noteDecls.get("border-left")).toMatch(/var\(--hh-physics-note-accent\)$/);
    expect(new Map(declarationsOf(find(".hh-physics-explore .hh-slot > *")[0].body)).get("order")).toBe("3");
    expect(new Map(declarationsOf(find(".hh-physics-explore .hh-screen > .hh-button")[0].body)).get("order")).toBe("4");
    const practise = find(PRACTISE_NOTE);
    expect(practise).toHaveLength(1);
    const practiseDecls = new Map(declarationsOf(practise[0].body));
    // The Practise note is one small muted line: 0.8125rem, muted token, no accent bar, no tinted background.
    expect(practiseDecls.get("font-size")).toBe("0.8125rem");
    expect(practiseDecls.get("background")).toBe("none");
    expect(practiseDecls.get("border")).toBe("0");
    expect(practiseDecls.has("border-left")).toBe(false);
  });

  test("the note selectors may set border and background but have no colour override (the Practise line takes the muted token), no hiding declaration, no generated content and no px font size", () => {
    for (const selector of [EXPLORE_NOTE, PRACTISE_NOTE]) {
      for (const b of find(selector)) {
        for (const [prop, val] of declarationsOf(b.body)) {
          expect(prop, selector).not.toBe("content");
          if (selector === PRACTISE_NOTE && prop === "color") expect(val, selector).toBe("var(--hh-color-muted-text)");
          else expect(prop, selector).not.toBe("color");
          if (prop === "display") expect(val, selector).not.toBe("none");
          if (prop === "visibility") expect(val, selector).not.toBe("hidden");
          if (prop === "opacity") expect(val, selector).not.toBe("0");
          if (prop === "font-size") expect(val, selector).toMatch(/rem$/);
        }
      }
    }
    expect(stripped).not.toMatch(/\.hh-physics-explore[^{]*::?(before|after)/);
  });
});
describe("physics.css assumption note emphasis [static]", () => {
  // Only the explore-step note keeps the accent bar and the tinted background. The Practise line is plain.
  const NOTE_SELECTORS = [".hh-physics-explore .hh-screen__text:nth-of-type(-n + 2)"];
  test("the note colours are six-digit hex variables used through var()", () => {
    expect(value("--hh-physics-note-accent")).toMatch(/^#[0-9a-f]{6}$/i);
    expect(value("--hh-physics-note-background")).toMatch(/^#[0-9a-f]{6}$/i);
    for (const selector of NOTE_SELECTORS) {
      for (const b of blocks.filter((x) => x.selector === selector)) {
        const d = new Map(declarationsOf(b.body));
        expect(d.get("border-left"), selector).toContain("var(--hh-physics-note-accent)");
        expect(d.get("background"), selector).toBe("var(--hh-physics-note-background)");
      }
    }
  });
  test("note text on the tinted background is at least 4.5", () => {
    // Text #ece6f5 (--hh-color-text) on note background #312126.
    // Linear channel = ((c / 255 + 0.055) / 1.055) ^ 2.4.
    // Text: R 236 -> 0.839, G 230 -> 0.791, B 245 -> 0.913.
    //   L = 0.2126 * 0.839 + 0.7152 * 0.791 + 0.0722 * 0.913 = 0.178 + 0.566 + 0.066 = 0.810.
    // Background: R 49 -> 0.031, G 33 -> 0.015, B 38 -> 0.019.
    //   L = 0.2126 * 0.031 + 0.7152 * 0.015 + 0.0722 * 0.019 = 0.0066 + 0.0108 + 0.0014 = 0.019.
    // Ratio = (0.810 + 0.05) / (0.019 + 0.05) = 0.860 / 0.069 = 12.5 (12.46 from the rounded figures, 12.50 unrounded), which is at least 4.5.
    const ratio = contrastRatio(value("--hh-color-text"), value("--hh-physics-note-background"));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeCloseTo(12.5, 0);
  });
  test("the accent border is at least 3 against the page background", () => {
    expect(contrastRatio(value("--hh-physics-note-accent"), value("--hh-color-background"))).toBeGreaterThanOrEqual(3);
  });
});
