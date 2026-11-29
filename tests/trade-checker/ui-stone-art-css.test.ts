import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Task 11.5, Requirement 140: the shared Haunted_Stone art, read from the CSS text.
const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The stone art block: from the stone custom properties to the first shape mark rule (the dagger rules sit earlier). */
const artStart = css.indexOf("--trade-stone-text");
const artEnd = css.indexOf(".trade-shape {");
const artCss = css.slice(artStart, artEnd);

/** The body text of the rule in the stone art block whose selector equals `selector` (whitespace-normalised). */
function rule(selector: string): string {
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(artCss)) !== null) {
    const names = (match[1] ?? "").split(",").map((s) => s.trim().replace(/\s+/g, " "));
    if (names.length === 1 && names[0] === selector) return match[2] ?? "";
  }
  throw new Error("rule not found: " + selector);
}

/** Every decoded SVG data image in the CSS text. */
function images(source: string): string[] {
  const out: string[] = [];
  const re = /url\("data:image\/svg\+xml,([^"]*)"\)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) out.push(decodeURIComponent(match[1] ?? ""));
  return out;
}

/** The custom property `name` on `.hh-root`, as one decoded image. */
function sprite(name: string): string {
  const re = new RegExp("--" + name + ":\\s*url\\(\"data:image/svg\\+xml,([^\"]*)\"\\)");
  const match = re.exec(css);
  if (match === null) throw new Error("custom property not found: " + name);
  return decodeURIComponent(match[1] ?? "");
}

/** The bounding box of the absolute path commands M H V L Q Z (control points count, which only widens the box). */
function bounds(d: string): { minX: number; maxX: number; minY: number; maxY: number } {
  const tokens = d.match(/[MHVLQZ]|-?\d*\.?\d+/g) ?? [];
  let x = 0;
  let y = 0;
  const xs: number[] = [];
  const ys: number[] = [];
  const point = (px: number, py: number): void => {
    xs.push(px);
    ys.push(py);
  };
  let i = 0;
  let cmd = "";
  const num = (): number => Number(tokens[i++]);
  while (i < tokens.length) {
    const token = tokens[i] ?? "";
    if (/[MHVLQZ]/.test(token)) {
      cmd = token;
      i += 1;
      if (cmd === "Z") continue;
    }
    if (cmd === "H") x = num();
    else if (cmd === "V") y = num();
    else if (cmd === "Q") {
      const cx = num();
      const cy = num();
      point(cx, cy);
      x = num();
      y = num();
    } else {
      x = num();
      y = num();
    }
    point(x, y);
  }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** The union box of the paths inside the dark `#2a2c30` letter group of an image. */
function ripBox(image: string): { minX: number; maxX: number; minY: number; maxY: number } {
  const group = /<g fill='#2a2c30'[^>]*>(.*?)<\/g>/.exec(image);
  expect(group).not.toBeNull();
  const ds = [...(group?.[1] ?? "").matchAll(/ d='([^']*)'/g)].map((m) => m[1] ?? "");
  expect(ds.length).toBe(3);
  const boxes = ds.map(bounds);
  return {
    minX: Math.min(...boxes.map((b) => b.minX)),
    maxX: Math.max(...boxes.map((b) => b.maxX)),
    minY: Math.min(...boxes.map((b) => b.minY)),
    maxY: Math.max(...boxes.map((b) => b.maxY)),
  };
}

const channel = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};
const luminance = (rgb: readonly [number, number, number]): number =>
  0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
const hex = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const ratio = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

describe("stone art data images", () => {
  const all = images(artCss);
  it("finds the cracks, moss, RIP and the two sprites", () => {
    expect(all.length).toBe(5);
  });
  it("has no text element, link, external URL, script or animation", () => {
    for (const image of all) {
      expect(image).not.toMatch(/<text|<tspan|<script|<animate|<set\b|<image|<use|<style|font/i);
      expect(image).not.toMatch(/href|xlink/i);
      // The only URL-like text is the xmlns declaration and the gradient fragment reference.
      const rest = image.replace("xmlns='http://www.w3.org/2000/svg'", "");
      expect(rest).not.toMatch(/https?:|\/\//);
      for (const ref of rest.matchAll(/url\(([^)]*)\)/g)) expect(ref[1]).toMatch(/^#/);
    }
  });
});

describe("stone art layers", () => {
  it("sets pointer-events: none on the mark, its two pseudo layers and the RIP", () => {
    for (const selector of [
      ".trade-tombstone-mark",
      ".trade-tombstone-mark::before",
      ".trade-tombstone-mark::after",
      ".trade-stone-rip",
    ]) {
      expect(rule(selector), selector).toMatch(/pointer-events\s*:\s*none/);
    }
  });
  it("puts the mark behind the text, absolute, filling the stone", () => {
    const mark = rule(".trade-tombstone-mark");
    expect(mark).toMatch(/position\s*:\s*absolute/);
    expect(mark).toMatch(/inset\s*:\s*0\s*;/);
    expect(mark).toMatch(/z-index\s*:\s*-1/);
  });
  it("paints the gradient, the 2px dark edge and the outer green glow", () => {
    const mark = rule(".trade-tombstone-mark");
    expect(mark).toMatch(/linear-gradient\(\s*180deg\s*,\s*#6e7176\s*,\s*#43464b\s*\)/);
    expect(mark).toMatch(/inset 0 0 0 2px #2a2c30/);
    expect(mark).toMatch(/0 0 0\.75rem rgba\(126, 224, 181, 0\.35\)/);
  });
  it("keeps the moss, mist and soil in a fixed 2rem base at the bottom (changed in task 11.17, was the bottom 14%)", () => {
    const after = rule(".trade-tombstone-mark::after");
    expect(after).toMatch(/height\s*:\s*2rem/);
    expect(after).toMatch(/bottom\s*:\s*0/);
    expect(after).toMatch(/#1a1612/);
    expect(after).toMatch(/#3f6b3a|%233f6b3a/);
  });
  it("draws cracks only in the outer 12% (x under 12 or over 88 of 100)", () => {
    const crack = images(rule(".trade-tombstone-mark::before"))[0] ?? "";
    for (const m of crack.matchAll(/ d='([^']*)'/g)) {
      // Each stroke is a run of absolute M/L points. Split at M and check every x.
      for (const [px] of [...(m[1] ?? "").matchAll(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g)].map((p) => [Number(p[1])] as const)) {
        expect(px <= 12 || px >= 88).toBe(true);
      }
    }
  });
  it("chips every third stone by clip-path", () => {
    const text = rule(".trade-tombstone:nth-child(3n) > .trade-tombstone-mark");
    expect(text).toMatch(/clip-path\s*:\s*polygon\(/);
  });
  it("has no dagger content in the new art rules, and the mark pseudo-element is empty", () => {
    expect(rule(".trade-tombstone-mark::before")).toMatch(/content\s*:\s*""/);
    expect(rule(".trade-tombstone-mark::after")).toMatch(/content\s*:\s*""/);
    expect(rule(".trade-stone-rip")).not.toMatch(/2020/);
  });
});

describe("stone tilt and motion", () => {
  it("tilts odd stones -1.5deg and even stones +1.5deg, at most 2deg", () => {
    expect(rule(".trade-tombstones > .trade-tombstone:nth-child(odd)")).toMatch(/rotate\(-1\.5deg\)/);
    expect(rule(".trade-tombstones > .trade-tombstone:nth-child(even)")).toMatch(/rotate\(1\.5deg\)/);
    const angles = [...artCss.matchAll(/rotate\((-?\d*\.?\d+)deg\)/g)].map((m) => Math.abs(Number(m[1])));
    expect(angles.length).toBeGreaterThan(0);
    for (const a of angles) expect(a).toBeLessThanOrEqual(4);
    // Large stones (the warning stones) use at most 2.
    for (const sel of [":nth-child(odd)", ":nth-child(even)"]) {
      const body = rule(".trade-tombstones > .trade-tombstone" + sel);
      expect(Math.abs(Number(/rotate\((-?[\d.]+)deg\)/.exec(body)?.[1]))).toBeLessThanOrEqual(2);
    }
  });
  it("has no transition, animation or @keyframes in the stone art block, and no @keyframes in the sheet", () => {
    expect(artStart).toBeGreaterThan(-1);
    expect(artEnd).toBeGreaterThan(artStart);
    expect(artCss).not.toMatch(/transition|animation/);
    expect(css).not.toMatch(/@keyframes/);
  });
});

describe("RIP geometry", () => {
  /*
   * Hand-worked.
   * Card sprite, viewBox 64 wide and 76 high. The dark RIP paths run x 22 to 42, so the centre is (22 + 42) / 2 = 32,
   * and 64 / 2 = 32. The lowest y is 32, and 0.45 x 76 = 34.2, so 32 <= 34.2.
   * Simulate sprite, viewBox 30 by 38. RIP x 8 to 22 gives (8 + 22) / 2 = 15 = 30 / 2. The lowest y is 15 and
   * 0.45 x 38 = 17.1, so 15 <= 17.1.
   * Large stone .trade-stone-rip box 48 wide (3rem at 16px). Letters x 8 to 40 give (8 + 40) / 2 = 24 = 48 / 2.
   * The block is 24 high and its letters end at y 21, and the stone's first 45% is far below that (see 11.11).
   */
  it("centres the card sprite RIP and keeps it above 45% of the height", () => {
    const image = sprite("trade-stone-sprite-card");
    expect(image).toMatch(/viewBox='0 0 64 76'/);
    const box = ripBox(image);
    expect(box.minX).toBe(22);
    expect(box.maxX).toBe(42);
    expect((box.minX + box.maxX) / 2).toBeCloseTo(64 / 2, 0);
    expect(box.maxY).toBeLessThanOrEqual(0.45 * 76);
  });
  it("centres the Simulate sprite RIP and keeps it above 45% of the height", () => {
    const image = sprite("trade-stone-sprite-sim");
    expect(image).toMatch(/viewBox='0 0 30 38'/);
    const box = ripBox(image);
    expect(box.minX).toBe(8);
    expect(box.maxX).toBe(22);
    expect((box.minX + box.maxX) / 2).toBeCloseTo(30 / 2, 0);
    expect(box.maxY).toBeLessThanOrEqual(0.45 * 38);
  });
  it("centres the large-stone RIP in its 3rem by 1.5rem box", () => {
    const body = rule(".trade-stone-rip");
    expect(body).toMatch(/width\s*:\s*3rem/);
    expect(body).toMatch(/height\s*:\s*1\.5rem/);
    expect(body).toMatch(/margin\s*:\s*1rem auto 0\.5rem/);
    expect(body).toMatch(/display\s*:\s*block/);
    const image = images(body)[0] ?? "";
    expect(image).toMatch(/viewBox='0 0 48 24'/);
    const box = ripBox(image);
    expect(box.minX).toBe(8);
    expect(box.maxX).toBe(40);
    expect((box.minX + box.maxX) / 2).toBe(48 / 2);
  });
  it("puts a lighter copy offset by 1 unit under the dark copy", () => {
    for (const image of [images(rule(".trade-stone-rip"))[0] ?? "", sprite("trade-stone-sprite-card"), sprite("trade-stone-sprite-sim")]) {
      const light = image.indexOf("fill='#8b8e94'");
      const dark = image.indexOf("<g fill='#2a2c30'");
      expect(light).toBeGreaterThan(-1);
      expect(dark).toBeGreaterThan(light);
      expect(image).toMatch(/translate\(1 1\)/);
    }
  });
});

describe("stone text contrast", () => {
  /*
   * WCAG 2.x: channel c = v / 255, then c / 12.92 if c <= 0.03928, else ((c + 0.055) / 1.055) ^ 2.4.
   * L = 0.2126 R + 0.7152 G + 0.0722 B. Ratio = (L1 + 0.05) / (L2 + 0.05).
   * #6e7176 is (110, 113, 118): 110 -> 0.1559, 113 -> 0.1651, 118 -> 0.1812.
   * L = 0.2126 x 0.1559 + 0.7152 x 0.1651 + 0.0722 x 0.1812 = 0.0331 + 0.1181 + 0.0131 = 0.1643.
   * White has L = 1, so the ratio is 1.05 / 0.2143 = 4.90 (about 4.9 to 1).
   * #43464b is (67, 70, 75), darker, so the ratio is higher (about 8.6).
   * The mist is rgba(236, 230, 245, 0.18) over #43464b: 0.82 x 67 + 0.18 x 236 = 97.4, 0.82 x 70 + 0.18 x 230 = 98.8,
   * 0.82 x 75 + 0.18 x 245 = 105.6, which is darker than #6e7176 in every channel, so the ratio stays above 4.9.
   */
  it("defines the text colour as white", () => {
    expect(css).toMatch(/--trade-stone-text\s*:\s*#ffffff\s*;/);
  });
  it("gives white at least 4.5 to 1 on the lightest stone colour (about 4.9)", () => {
    const r = ratio(luminance(hex("#ffffff")), luminance(hex("#6e7176")));
    expect(r).toBeGreaterThanOrEqual(4.5);
    expect(r).toBeGreaterThan(4.85);
    expect(r).toBeLessThan(4.95);
  });
  it("gives white at least 4.5 to 1 on the darkest stone colour and on the mist over it", () => {
    expect(ratio(1, luminance(hex("#43464b")))).toBeGreaterThanOrEqual(4.5);
    const base = hex("#43464b");
    const mist = hex("#ece6f5");
    const mixed: [number, number, number] = [
      0.82 * base[0] + 0.18 * mist[0],
      0.82 * base[1] + 0.18 * mist[1],
      0.82 * base[2] + 0.18 * mist[2],
    ];
    expect(ratio(1, luminance(mixed))).toBeGreaterThanOrEqual(4.5);
  });
});
