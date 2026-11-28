import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Task 10.25 (Requirement 102): the spider data image lives in the `.hh-physics-spider` rule of skeleton/shell.css.
const css = readTextFile("../skeleton/shell.css", import.meta.url);
const rule = cssBlocks(css).find((b) => b.selector === ".hh-physics-spider" && b.media === null);
const value = (property: string): string | undefined =>
  declarationsOf(rule?.body ?? "").find(([p]) => p === property)?.[1];
const image = decodeURIComponent(/data:image\/svg\+xml,([^"]*)"/.exec(rule?.body ?? "")?.[1] ?? "");

describe("spider image in shell.css", () => {
  test("the rule and its data image are found", () => {
    // One rule with one data image: 1 rule found, and the decoded text starts with the svg tag.
    expect(rule).toBeDefined();
    expect(image.startsWith("<svg ")).toBe(true);
  });

  test("the thread is 42 units long", () => {
    // The thread path is M30 0L30 42: from y = 0 to y = 42, so 42 - 0 = 42 units.
    const m = /<path d='M(\d+) (\d+)L(\d+) (\d+)'[^>]*stroke='rgba\(236,230,245,\.45\)'/.exec(image);
    expect(m).not.toBeNull();
    expect(parseInt(m![4], 10) - parseInt(m![2], 10)).toBe(42);
    // The thread is straight: x 30 at both ends, so the length is only the y difference.
    expect(m![1]).toBe(m![3]);
  });

  test("eight leg paths, four per side", () => {
    // The legs are the paths inside the one group stroked #6b5f85: 4 per side x 2 sides = 8.
    const group = /<g [^>]*stroke='#6b5f85'[^>]*>([\s\S]*?)<\/g>/.exec(image);
    expect(group).not.toBeNull();
    const legs = group![1].match(/<path /g) ?? [];
    expect(legs.length).toBe(8);
  });

  test("each leg bends", () => {
    // Each leg is M a L b L c: 3 points, 2 segments, so exactly 2 "L" commands = a bend at the middle point.
    const group = /<g [^>]*stroke='#6b5f85'[^>]*>([\s\S]*?)<\/g>/.exec(image)!;
    const paths = [...group[1].matchAll(/ d='([^']*)'/g)].map((m) => m[1]);
    expect(paths.length).toBe(8);
    for (const d of paths) expect((d.match(/L/g) ?? []).length, d).toBe(2);
  });

  test("the colours are present", () => {
    // Legs #6b5f85, body and head #1a1428, outline #5e5378, eyes and hourglass #ff6b5b, thread rgba(236,230,245,.45): 5 colours.
    for (const colour of ["#6b5f85", "#1a1428", "#5e5378", "#ff6b5b", "rgba(236,230,245,.45)"]) {
      expect(image, colour).toContain(colour);
    }
  });

  test("the image has no text, gradient, filter or style attribute", () => {
    // None of these four tags or attributes is drawn, so each count is 0.
    expect(image).not.toMatch(/<text\b/);
    expect(image).not.toMatch(/gradient/i);
    expect(image).not.toMatch(/<filter\b/);
    expect(image).not.toMatch(/\sstyle=/);
  });

  test("the rule does not animate and ignores the pointer", () => {
    // Declared properties are checked by name: no animation* or transition* name, pointer-events is none.
    const names = declarationsOf(rule!.body).map(([p]) => p);
    expect(names.some((p) => /^(animation|transition)/.test(p))).toBe(false);
    expect(value("pointer-events")).toBe("none");
  });
});

describe("spider element in stage.tsx", () => {
  // Requirement 102.5: exactly one empty div with aria-hidden, so the spider is hidden and holds no text.
  const source = readTextFile("../apps/physics/src/stage/stage.tsx", import.meta.url);

  test("is one empty aria-hidden div with no text", () => {
    // The class name appears once, and its tag is self-closing, so the element has 0 children and 0 characters of text.
    expect(source.match(/hh-physics-spider/g)?.length).toBe(1);
    expect(source).toContain('<div className="hh-physics-spider" aria-hidden="true" />');
  });
});
