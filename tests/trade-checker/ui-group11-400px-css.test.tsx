// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { contrastRatio, cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.14, Requirement 143 (criteria 1, 2, 7) and 140.6 to 140.8: 400px and tap-size checks read from the CSS text.
// jsdom has no layout, so each check reads the rules. The hand check at 400px stays with the user.
afterEach(cleanup);

const tradeCss = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const shellCss = readTextFile("../../skeleton/shell.css", import.meta.url);
const tradeBlocks = cssBlocks(tradeCss);
const shellBlocks = cssBlocks(shellCss);

// ---- small cascade helper -------------------------------------------------------------------------------------

type Spec = [number, number, number];

function splitTop(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      out.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(text.slice(start).trim());
  return out.filter((part) => part !== "");
}

function compare(a: Spec, b: Spec): number {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function specificity(selector: string): Spec {
  const total: Spec = [0, 0, 0];
  const rest = selector.replace(/:(is|not|where|has)\(((?:[^()]|\([^()]*\))*)\)/g, (_m, name: string, args: string) => {
    if (name === "where") return "";
    let best: Spec = [0, 0, 0];
    for (const arg of splitTop(args)) {
      const found = specificity(arg);
      if (compare(found, best) > 0) best = found;
    }
    total[0] += best[0];
    total[1] += best[1];
    total[2] += best[2];
    return "";
  });
  total[0] += (rest.match(/#[\w-]+/g) ?? []).length;
  total[1] += (rest.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) ?? []).length;
  total[2] += (rest.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) ?? []).length + (rest.match(/::[\w-]+/g) ?? []).length;
  return total;
}

interface Source {
  blocks: ReturnType<typeof cssBlocks>;
  rank: number;
}
const SOURCES: Source[] = [
  { blocks: shellBlocks, rank: 0 },
  { blocks: tradeBlocks, rank: 1 },
];

/** The winning declared value of a property for an element, by specificity and then source order. */
function cascade(el: Element, property: string): string | null {
  let winner: { spec: Spec; rank: number; order: number; value: string } | null = null;
  let order = 0;
  for (const source of SOURCES) {
    for (const block of source.blocks) {
      order += 1;
      if (block.selector.startsWith("@")) continue;
      for (const selector of splitTop(block.selector)) {
        let hit = false;
        try {
          hit = el.matches(selector);
        } catch {
          hit = false;
        }
        if (!hit) continue;
        const value = declarationsOf(block.body)
          .filter(([p]) => p === property)
          .map(([, v]) => v)
          .pop();
        if (value === undefined) continue;
        const spec = specificity(selector);
        if (
          winner === null ||
          compare(spec, winner.spec) > 0 ||
          (compare(spec, winner.spec) === 0 && (source.rank > winner.rank || (source.rank === winner.rank && order > winner.order)))
        ) {
          winner = { spec, rank: source.rank, order, value };
        }
      }
    }
  }
  return winner === null ? null : winner.value;
}

/** A px or rem length in px, or 0 for anything else (auto, %, calc). */
function px(value: string | null): number {
  if (value === null) return 0;
  const m = /^(-?\d*\.?\d+)(px|rem)$/.exec(value.trim());
  if (m === null) return 0;
  return Number(m[1]) * (m[2] === "rem" ? 16 : 1);
}

// ---- tap size -------------------------------------------------------------------------------------------------

describe("Tap targets on the Check tab (Requirement 143.2)", () => {
  it("gives every button, tab, pill button, range input, number box and Details button min-height and min-width of 44px", () => {
    // Hand-worked: skeleton/shell.css sets min-width and min-height 2.75rem on every button, select and input
    // inside .hh-shell. 2.75 x 16 = 44px. The number box (a span around the input) carries its own 44px rule.
    render(<TradeApp applyTitle={vi.fn()} />);
    const controls = Array.from(document.querySelectorAll("button, select, input, [role='tab']")).filter(
      (el) => el.closest(".trade-tab-off") === null && el.getAttribute("type") !== "hidden",
    );
    expect(controls.length).toBeGreaterThan(20);
    const failures: string[] = [];
    for (const control of controls) {
      const inBox = control.parentElement?.classList.contains("trade-field-box") === true;
      const target = inBox ? (control.parentElement as Element) : control;
      const minHeight = Math.max(px(cascade(target, "min-height")), px(cascade(target, "height")));
      const minWidth = px(cascade(target, "min-width"));
      if (minHeight < 44 || minWidth < 44) {
        const name = control.tagName.toLowerCase() + "." + control.className + "[" + (control.getAttribute("type") ?? "") + "]";
        failures.push(`${name} minHeight=${String(minHeight)} minWidth=${String(minWidth)}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it("covers each kind of control the task names", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const has = (selector: string): boolean => document.querySelector(selector) !== null;
    expect(has("[role='tab']")).toBe(true);
    expect(has(".trade-market-button")).toBe(true);
    expect(has("input[type='range']")).toBe(true);
    expect(has(".trade-field-box input")).toBe(true);
    expect(has(".trade-details-button")).toBe(true);
  });
});

// ---- wrapping, widths, clipping -------------------------------------------------------------------------------

function declsOf(selector: string): Map<string, string> {
  const found = tradeBlocks.filter((b) => b.selector === selector);
  expect(found.length, selector).toBeGreaterThan(0);
  const out = new Map<string, string>();
  for (const block of found) for (const [p, v] of declarationsOf(block.body)) out.set(p, v);
  return out;
}

describe("Narrow containers (Requirement 143.1)", () => {
  it("lets every new flex row that holds controls wrap", () => {
    for (const selector of [".trade-chart-row", ".trade-chip-row", ".trade-footer-line", ".trade-market-group"]) {
      const d = declsOf(selector);
      expect(d.get("display"), selector).toBe("flex");
      expect(d.get("flex-wrap"), selector).toBe("wrap");
    }
  });

  it("gives every new panel and text column min-width: 0", () => {
    for (const selector of [".trade-chart-panel", ".trade-checks-panel", ".trade-verdict-text"]) {
      expect(declsOf(selector).get("min-width"), selector).toBe("0");
    }
  });

  it("lets the grids shrink with a zero minimum track", () => {
    // minmax(0, 1fr) and minmax(min(100%, 16rem), 1fr) both stay within the container.
    expect(declsOf(".trade-footer-sections").get("grid-template-columns")).toContain("min(100%");
    expect(declsOf(".trade-checks-list").get("--hh-checks-columns")).toContain("minmax(0, 1fr)");
    expect(declsOf(".trade-field").get("grid-template-columns")).toContain("minmax(0, 1fr)");
  });

  it("sets no fixed width above 320px (the Card at 400px) on a group 11 container", () => {
    // Hand-worked: a 400px window less the page padding is a Card of about 320px. 18.75rem = 300px and 16.25rem = 260px.
    const names = /trade-(chart|checks|verdict|stone|chip|pill|footer|field-box|more|stage-actions|overview|tiles)/;
    const widthProps = new Set(["width", "min-width", "min-inline-size", "flex-basis", "inline-size"]);
    const failures: string[] = [];
    for (const block of tradeBlocks) {
      if (!names.test(block.selector) || block.selector.includes("visually-hidden")) continue;
      for (const [property, value] of declarationsOf(block.body)) {
        if (widthProps.has(property) && px(value) > 320) failures.push(`${block.selector} { ${property}: ${value} }`);
        if (property === "flex") {
          const basis = value.split(/\s+/)[2];
          if (basis !== undefined && px(basis) > 320) failures.push(`${block.selector} { flex: ${value} }`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("keeps the 130px number box inside its row with max-width: 100%", () => {
    const d = declsOf(".trade-field-box");
    expect(d.get("width")).toBe("130px");
    expect(d.get("max-width")).toBe("100%");
  });

  it("uses no overflow: hidden on a group 11 rule, except the visually hidden clip rules", () => {
    const names = /trade-(chart|checks|verdict|stone|tombstone|chip|pill|footer|field|more|stage-actions|overview|tiles|details)/;
    const failures: string[] = [];
    for (const block of tradeBlocks) {
      if (!names.test(block.selector)) continue;
      if (block.selector.includes("visually-hidden") || block.selector.includes("legend")) continue;
      for (const [property, value] of declarationsOf(block.body)) {
        if (/^overflow(-x|-y)?$/.test(property) && /hidden|clip/.test(value)) failures.push(`${block.selector} { ${property}: ${value} }`);
      }
    }
    expect(failures).toEqual([]);
  });

  it("uses no CSS order and no -reverse direction in the Trade checker sheet", () => {
    const stripped = tradeCss.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(stripped).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(stripped).not.toMatch(/-reverse/);
  });

  it("draws the chart label at 14px in a 360 unit wide view box", () => {
    // Hand-worked: at 400px the Card is about 320px and the chart SVG about 280px, so 14 units draw at
    // 14 x 280 / 360 = 10.888..., about 10.9px (accepted, the mockup scales the same way).
    expect((14 * 280) / 360).toBeCloseTo(10.9, 1);
    expect(declsOf(".trade-chart-label").get("font-size")).toBe("14px");
    const svg = declsOf(".trade-chart-svg");
    expect(svg.get("width")).toBe("100%");
    expect(svg.get("height")).toBe("auto");
  });
});

// ---- stone text contrast and RIP geometry ---------------------------------------------------------------------

/** The bounding box of the closed paths in a data image group, from the absolute commands M L H V Q Z. */
function bbox(d: string): { x0: number; x1: number; y0: number; y1: number } {
  let x = 0;
  let y = 0;
  const xs: number[] = [];
  const ys: number[] = [];
  const put = (px_: number, py: number): void => {
    xs.push(px_);
    ys.push(py);
  };
  for (const m of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (m[2] ?? "").trim().split(/[\s,]+/).filter((s) => s !== "").map(Number);
    switch (m[1]) {
      case "M":
      case "L":
        [x, y] = [n[0], n[1]];
        put(x, y);
        break;
      case "H":
        x = n[0];
        put(x, y);
        break;
      case "V":
        y = n[0];
        put(x, y);
        break;
      case "Q":
        put(n[0], n[1]);
        [x, y] = [n[2], n[3]];
        put(x, y);
        break;
      default:
        break;
    }
  }
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

function dataImageOf(declaration: string): string {
  const m = /url\("data:image\/svg\+xml,([^"]*)"\)/.exec(declaration);
  if (m === null) throw new Error("no data image");
  return decodeURIComponent(m[1]);
}

/** The dark RIP group is the last <g> of the image; its paths are the three letters. */
function ripBox(svg: string): { x0: number; x1: number; y0: number; y1: number; w: number; h: number } {
  const view = /viewBox='0 0 (\d+) (\d+)'/.exec(svg);
  if (view === null) throw new Error("no viewBox");
  const groups = Array.from(svg.matchAll(/<g[^>]*>([\s\S]*?)<\/g>/g));
  const last = groups[groups.length - 1]?.[1] ?? "";
  const paths = Array.from(last.matchAll(/ d='([^']*)'/g)).map((m) => bbox(m[1]));
  return {
    x0: Math.min(...paths.map((p) => p.x0)),
    x1: Math.max(...paths.map((p) => p.x1)),
    y0: Math.min(...paths.map((p) => p.y0)),
    y1: Math.max(...paths.map((p) => p.y1)),
    w: Number(view[1]),
    h: Number(view[2]),
  };
}

describe("Haunted_Stone text and RIP (Requirements 140.6 to 140.8, 141.6)", () => {
  const root = tradeBlocks.filter((b) => b.selector === ".hh-root").flatMap((b) => declarationsOf(b.body));
  const custom = (name: string): string => root.filter(([p]) => p === name).map(([, v]) => v).pop() ?? "";

  it("keeps white stone text at 4.5 to 1 or more on the lightest stone colour", () => {
    // Hand-worked: white luminance 1, #6e7176 luminance about 0.1697, ratio (1 + 0.05) / (0.1697 + 0.05) = 4.78.
    expect(custom("--trade-stone-text")).toBe("#ffffff");
    expect(contrastRatio("#ffffff", "#6e7176")).toBeGreaterThanOrEqual(4.5);
    expect(declsOf(".trade-tombstones > .trade-tombstone").get("color")).toBe("var(--trade-stone-text)");
  });

  it("centres the RIP letters of both sprites and keeps them above 45% of the height", () => {
    // Hand-worked, card sprite 64 by 76: letters x 22 to 42, centre 32 = 64 / 2; bottom y 32, 32 / 76 = 42%.
    // Simulate sprite 30 by 38: letters x 8 to 22, centre 15 = 30 / 2; bottom y 15, 15 / 38 = 39%.
    for (const name of ["--trade-stone-sprite-card", "--trade-stone-sprite-sim"]) {
      const box = ripBox(dataImageOf(custom(name)));
      expect(Math.abs((box.x0 + box.x1) / 2 - box.w / 2), name).toBeLessThanOrEqual(0.5);
      expect(box.y1 / box.h, name).toBeLessThan(0.45);
    }
  });

  it("centres the RIP of a large stone and keeps its bottom above 45% of the minimum stone height", () => {
    // Hand-worked: view box 48 by 24, letters x 8 to 40 (centre 24) and y 3 to 21. The block is 3rem by 1.5rem,
    // margin 1rem auto 0.5rem, under a top padding of 0.75rem. Letters bottom = 0.75 + 1 + 21 / 24 x 1.5 = 3.0625rem.
    // Changed in task 11.17: the minimum height is 12rem. 3.0625 / 12rem = 25.5%, under 45%.
    const rip = declsOf(".trade-stone-rip");
    const box = ripBox(dataImageOf(rip.get("background") ?? ""));
    expect(Math.abs((box.x0 + box.x1) / 2 - box.w / 2)).toBeLessThanOrEqual(0.5);
    expect(rip.get("margin")).toBe("1rem auto 0.5rem");
    const stone = declsOf(".trade-tombstones > .trade-tombstone");
    expect(stone.get("padding")).toMatch(/^0\.75rem /);
    expect(stone.get("min-height")).toBe("12rem");
    const bottom = 0.75 + 1 + (box.y1 / box.h) * 1.5;
    expect(bottom).toBeCloseTo(3.0625, 4);
    expect(bottom / 12).toBeLessThan(0.45);
  });

  it("puts the RIP and the art inside the stone that carries the tilt, tilting 2deg at most", () => {
    const odd = declsOf(".trade-tombstones > .trade-tombstone:nth-child(odd)").get("transform") ?? "";
    const even = declsOf(".trade-tombstones > .trade-tombstone:nth-child(even)").get("transform") ?? "";
    for (const transform of [odd, even]) {
      const m = /^rotate\((-?[\d.]+)deg\)$/.exec(transform);
      expect(m).not.toBeNull();
      expect(Math.abs(Number(m?.[1]))).toBeLessThanOrEqual(2);
    }
    // The RIP and the mark carry no transform of their own, so they tilt only with the stone.
    expect(declsOf(".trade-stone-rip").has("transform")).toBe(false);
    expect(declsOf(".trade-tombstone-mark").get("transform")).toBe("none");
  });
});
