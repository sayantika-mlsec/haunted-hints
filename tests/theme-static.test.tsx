// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { act, render } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

// Text checks on skeleton/theme.css. jsdom has no layout, so the file text is read.

const raw = readTextFile("../skeleton/theme.css", import.meta.url);
const css = raw.replace(/\/\*[\s\S]*?\*\//g, "");
const blocks = cssBlocks(raw);

// Every url("...") argument in the file.
function urlArguments(): string[] {
  const out: string[] = [];
  for (const m of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)/g)) {
    out.push((m[1] ?? m[2] ?? m[3] ?? "").trim());
  }
  return out;
}

describe("theme.css static rules", () => {
  it("has no @import", () => {
    expect(css).not.toMatch(/@import/i);
  });

  it("has no @font-face", () => {
    expect(css).not.toMatch(/@font-face/i);
  });

  it("never removes the focus outline", () => {
    // "outline: none" and "outline: 0" (with optional space, !important or a unit) are both failures.
    expect(css).not.toMatch(/outline\s*:\s*(none|0(?![.\d]))/i);
    expect(css).not.toMatch(/outline-style\s*:\s*none/i);
  });

  it("uses only inline SVG data URLs in url()", () => {
    const urls = urlArguments();
    // The file has images, so an empty list would mean the scan found nothing.
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) {
      expect(u.startsWith("data:image/svg+xml")).toBe(true);
    }
  });

  it("starts every class selector with hh-", () => {
    const classes: string[] = [];
    for (const block of blocks) {
      // Only the selector text is scanned, so dots inside values are not read as classes.
      for (const m of block.selector.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classes.push(m[1]);
    }
    expect(classes.length).toBeGreaterThan(0);
    for (const name of classes) {
      expect(name.startsWith("hh-")).toBe(true);
    }
  });

  it("sets every content value to the empty string", () => {
    const values: string[] = [];
    for (const block of blocks) {
      for (const [property, value] of declarationsOf(block.body)) {
        if (property === "content") values.push(value);
      }
    }
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) {
      expect(value).toMatch(/^(""|'')$/);
    }
  });

  it("renders a candle row with no text and no svg element", () => {
    const made = makeUiEngine({ budget: 3 });
    toPractise(made.engine);
    const { container } = render(
      <PractisePanel
        engine={made.engine}
        catalogues={made.catalogues}
        lesson={made.lesson}
        decimalsFor={decimalsFor}
      />,
    );
    const row = container.querySelector(".hh-candles");
    expect(row).not.toBeNull();
    expect(row?.textContent).toBe("");
    expect(row?.querySelector("svg")).toBeNull();
    expect(row?.querySelectorAll(".hh-candle").length).toBe(3);
  });

  it("draws lit and out candles with different images", () => {
    const imageOf = (selector: string): string => {
      const block = blocks.find((b) => b.selector === selector);
      expect(block, selector).toBeDefined();
      const found = declarationsOf(block?.body ?? "").find(([p]) => p === "background-image");
      expect(found, selector).toBeDefined();
      return found?.[1] ?? "";
    };
    const lit = imageOf(".hh-candle--lit");
    const out = imageOf(".hh-candle--out");
    expect(lit.startsWith("url(")).toBe(true);
    expect(out.startsWith("url(")).toBe(true);
    expect(lit).not.toBe(out);
  });

  it("renders a ghost with no text and no svg element", () => {
    const made = makeUiEngine({ budget: 5 });
    toPractise(made.engine);
    const { container } = render(
      <PractisePanel
        engine={made.engine}
        catalogues={made.catalogues}
        lesson={made.lesson}
        decimalsFor={decimalsFor}
      />,
    );
    // One wrong answer (1000 away from the right value) gives hint level 1 and shows the ghost.
    const state = made.engine.getState();
    const step = made.lesson.problems
      .find((p) => p.id === state.problemId)
      ?.steps.find((s) => s.id === state.stepId);
    if (step === undefined) throw new Error("no current step");
    act(() => {
      made.engine.submit(String(step.answer.value + 1000), step.answer.unit);
    });
    const ghost = container.querySelector(".hh-ghost");
    expect(ghost).not.toBeNull();
    expect(ghost?.textContent).toBe("");
    expect(ghost?.querySelector("svg")).toBeNull();
  });

  it("draws three different ghost images that get more opaque from level 1 to 3", () => {
    const imageOf = (selector: string): string => {
      const block = blocks.find((b) => b.selector === selector);
      expect(block, selector).toBeDefined();
      const found = declarationsOf(block?.body ?? "").find(([p]) => p === "background-image");
      expect(found, selector).toBeDefined();
      return found?.[1] ?? "";
    };
    const images = [1, 2, 3].map((n) => imageOf(`.hh-ghost--${n}`));
    for (const image of images) expect(image.startsWith("url(")).toBe(true);
    expect(new Set(images).size).toBe(3);
    // Highest fill-opacity in each decoded image. Levels 1, 2, 3 hold 0.33, 0.66, 1.
    const opacityOf = (image: string): number => {
      const decoded = decodeURIComponent(image);
      const values = Array.from(decoded.matchAll(/fill-opacity=['"]([\d.]+)['"]/g)).map((m) => Number(m[1]));
      expect(values.length).toBeGreaterThan(0);
      return Math.max(...values);
    };
    const [o1, o2, o3] = images.map(opacityOf);
    expect(o1).toBeLessThan(o2);
    expect(o2).toBeLessThan(o3);
  });
  it("has no prefers-reduced-motion block (the bats block moved to shell.css)", () => {
    const reduced = blocks.filter((b) => b.media !== null && /prefers-reduced-motion/i.test(b.media));
    expect(reduced.length).toBe(0);
  });

  it("has no @keyframes rule (the bat keyframes left theme.css)", () => {
    expect(css.match(/@keyframes\b/gi)?.length ?? 0).toBe(0);
  });

  it("has no text, links or scripts inside the decoded images", () => {
    const forbidden = ["<text", "<title", "<desc", "href", "xlink:href", "<script", "<foreignobject"];
    for (const u of urlArguments()) {
      const decoded = decodeURIComponent(u).toLowerCase();
      for (const word of forbidden) {
        expect(decoded.includes(word), word + " in " + decoded).toBe(false);
      }
    }
  });
});
