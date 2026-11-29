import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile, type CssBlock } from "../helpers/css";

// Requirement 129: the chart text looks no larger than 14px at 1440px and no smaller than now at 400px.
// The CSS text and the TSX source are read, because jsdom has no layout. The look is a hand check.
//
// On-screen size = font size x SVG width / viewBox width (320, read from streak-histogram.tsx).
//
// 1440px window, English and Bengali alike:
//   shell side padding 2rem = 32px, so shell = min(86rem = 1376, 1440 - 2 x 32 = 1376) = 1376px.
//   Row = Stage basis 23.75rem (380) + gap 1.5rem (24) + Card basis 38.75rem (620) = 1024px, at most 1376, so one row.
//   Free space = 1376 - 1024 = 352px, shared 1 : 2 (Card grow 2), so the Card gets 620 + 352 x 2 / 3 = 854.67px.
//   Card content = 854.67 - 2 x 1 (border) - 2 x 24 (padding 1.5rem) = 804.67px. This is the width the query reads.
//   Histogram box has a 1px border and 18px (1.125rem) padding: SVG = 804.67 - 2 - 36 = 766.67px.
//   Scale = 766.67 / 320 = 2.396. Content 804.67 is at least 40rem (640), so F = 5.8: 5.8 x 2.396 = 13.90px, at most 14.
//   (Before the change: 11 x 2.396 = 26.4px.)
// 400px window:
//   side padding 1rem = 16px, shell = min(1376, 400 - 2 x 16 = 368) = 368px. 1024 is more than 368, so the panels wrap.
//   The Card is alone on its row: 368px. Content = 368 - 2 - 48 = 318px, which is under 28rem (448), so F stays 11.
//   SVG = 318 - 2 - 36 = 280px. Scale = 280 / 320 = 0.875. 11 x 0.875 = 9.625px, at least 9.6 (the size before the change).
// Band edges: at 448px content F = 7.4 gives 7.4 x (448 - 38) / 320 = 9.48px. At 640px content F = 7.4 gives
//   7.4 x 602 / 320 = 13.92px, and F = 5.8 gives 5.8 x 602 / 320 = 10.91px.
// In-between case, not widened: a stacked Card at about 1000px has content near 886px, SVG 848px, and 5.8 x 848 / 320 = 15.4px.

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const shellCss = readTextFile("../../skeleton/shell.css", import.meta.url);
const themeCss = readTextFile("../../skeleton/theme.css", import.meta.url);
const tsx = readTextFile("../../apps/trade-checker/ui/streak-histogram.tsx", import.meta.url);

const tradeBlocks = cssBlocks(css);
const shellBlocks = cssBlocks(shellCss);
const themeBlocks = cssBlocks(themeCss);
const PX = 16;
const TEXT = [".trade-histogram-tick", ".trade-histogram-axis", ".trade-histogram-note"];

const selectorsOf = (b: CssBlock): string[] => b.selector.split(",").map((s) => s.trim());

/** Last declared value of `prop` in the rules whose selector list contains `selector`, with `media` ("any" ignores media). */
function value(blocks: CssBlock[], selector: string, prop: string, media: string | null = null): string | undefined {
  let found: string | undefined;
  for (const b of blocks) {
    if (!selectorsOf(b).includes(selector)) continue;
    if (media !== "any" && b.media !== media) continue;
    for (const [p, v] of declarationsOf(b.body)) if (p === prop) found = v;
  }
  return found;
}

function rem(text: string | undefined): number {
  const m = /^(\d+(?:\.\d+)?)rem$/.exec(text ?? "");
  expect(m, `a rem value, got ${text}`).not.toBeNull();
  return Number(m![1]) * PX;
}

function px(text: string | undefined): number {
  const m = /^(\d+(?:\.\d+)?)px$/.exec(text ?? "");
  expect(m, `a px value, got ${text}`).not.toBeNull();
  return Number(m![1]);
}

const viewBoxWidth = Number(/const WIDTH = (\d+);/.exec(tsx)?.[1]);
const border = px(value(themeBlocks, ".hh-root", "--hh-border-thin"));
const cardPadding = rem(value(shellBlocks, ".hh-shell__card", "--hh-panel-padding"));
const boxPadding = rem(value(tradeBlocks, ".trade-histogram", "padding"));
const gap = rem(value(shellBlocks, ".hh-shell__body", "gap"));
const stageBasis = rem(value(tradeBlocks, ".hh-shell", "--hh-stage-basis"));
const cardBasis = rem(value(tradeBlocks, ".hh-shell", "--hh-card-basis"));
const cardGrow = Number(value(tradeBlocks, ".hh-shell", "--hh-card-grow"));
const shellCap = rem(/min\((\d+(?:\.\d+)?rem),/.exec(value(shellBlocks, ".hh-shell", "width") ?? "")?.[1]);
const sideWide = rem(value(shellBlocks, ".hh-shell", "--hh-shell-side"));
const sideNarrow = rem(value(shellBlocks, ".hh-shell", "--hh-shell-side", "(max-width: 40rem)"));

/** Card content width, the width a container query on the Card reads, for a window width. */
function cardContent(window: number): number {
  const side = window <= 40 * PX ? sideNarrow : sideWide;
  const shell = Math.min(shellCap, window - 2 * side);
  const oneRow = stageBasis + gap + cardBasis;
  const card = oneRow <= shell ? cardBasis + ((shell - oneRow) * cardGrow) / (1 + cardGrow) : shell;
  return card - 2 * border - 2 * cardPadding;
}

/** Font size of the chart text at a Card content width: the base rule, then each container band that applies, in order. */
function fontSize(content: number): number {
  let size = px(value(tradeBlocks, ".trade-histogram-tick", "font-size"));
  for (const b of tradeBlocks) {
    const m = /^@container \(min-width: (\d+(?:\.\d+)?rem)\)$/.exec(b.selector);
    if (m === null || content < rem(m[1])) continue;
    for (const inner of cssBlocks(b.body)) {
      if (TEXT.every((t) => selectorsOf(inner).includes(t))) {
        const v = declarationsOf(inner.body).find(([p]) => p === "font-size")?.[1];
        if (v !== undefined) size = px(v);
      }
    }
  }
  return size;
}

function onScreen(window: number): number {
  const content = cardContent(window);
  const svg = content - 2 * border - 2 * boxPadding;
  return (fontSize(content) * svg) / viewBoxWidth;
}

describe("histogram text size (Requirement 129)", () => {
  it("reads the parent layout values the result depends on", () => {
    expect(viewBoxWidth).toBe(320);
    expect(tsx).toContain("viewBox={`0 0 ${WIDTH} ${HEIGHT}`}");
    expect([border, cardPadding, boxPadding, gap]).toEqual([1, 1.5 * PX, 1.125 * PX, 1.5 * PX]);
    expect([stageBasis, cardBasis, cardGrow, shellCap, sideWide, sideNarrow]).toEqual([380, 620, 2, 1376, 32, 16]);
    expect(value(shellBlocks, ".hh-shell", "width")).toBe("min(86rem, calc(100vw - 2 * var(--hh-shell-side)))");
    expect(value(shellBlocks, ".hh-shell__stage", "flex")).toBe("1 1 var(--hh-stage-basis, 28rem)");
    expect(value(shellBlocks, ".hh-shell__card", "flex")).toBe("var(--hh-card-grow, 1) 1 var(--hh-card-basis, 20rem)");
    expect(value(shellBlocks, ".hh-shell__body", "flex-wrap")).toBe("wrap");
    expect(value(shellBlocks, ".hh-shell__card", "padding")).toBe("var(--hh-panel-padding)");
    expect(value(tradeBlocks, ".hh-shell__card", "container-type")).toBe("inline-size");
    expect(value(tradeBlocks, ".trade-histogram", "box-sizing") ?? "content-box").toBe("content-box");
    expect(value(tradeBlocks, ".trade-histogram-svg", "width")).toBe("100%");
  });

  it("the Card content is 804.67px at 1440px and 318px at 400px", () => {
    expect(cardContent(1440)).toBeCloseTo(804.67, 2);
    expect(cardContent(400)).toBe(318);
  });

  it("the chart text is at most 14px at 1440px", () => {
    expect(fontSize(cardContent(1440))).toBe(5.8);
    expect(onScreen(1440)).toBeCloseTo(13.9, 1);
    expect(onScreen(1440)).toBeLessThanOrEqual(14);
  });

  it("the chart text is at least 9.6px at 400px, the size before the change", () => {
    expect(fontSize(cardContent(400))).toBe(11);
    expect(onScreen(400)).toBeCloseTo(9.625, 3);
    expect(onScreen(400)).toBeGreaterThanOrEqual(9.6);
  });

  it("the middle band keeps the text at 14px or less up to 40rem", () => {
    expect(fontSize(28 * PX)).toBe(7.4);
    expect((7.4 * (40 * PX - 38)) / viewBoxWidth).toBeLessThanOrEqual(14);
    expect(fontSize(40 * PX)).toBe(5.8);
  });

  it("the band rules sit on the Card query container and use no order or -reverse", () => {
    expect(css).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(css).not.toMatch(/-reverse/);
  });
});
