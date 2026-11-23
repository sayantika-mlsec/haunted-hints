import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

const MOTION = /\banimation(-[a-z-]+)?\s*:|\btransition(-[a-z-]+)?\s*:|@keyframes/;
const REDUCED = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/;

/** Returns a problem name for each rule the stylesheet breaks. */
function checkCss(css: string): string[] {
  const code = stripComments(css);
  const problems: string[] = [];
  if (MOTION.test(code) && !REDUCED.test(code)) problems.push("motion-without-reduced-motion");
  if (/(^|[;{\s])order\s*:/.test(code)) problems.push("order");
  if (/-reverse\b/.test(code)) problems.push("reverse");
  return problems;
}

describe("checkCss on in-memory sheets", () => {
  it("rejects an animation with no reduced-motion block", () => {
    expect(checkCss(".a { animation: x 1s; }")).toEqual(["motion-without-reduced-motion"]);
  });
  it("rejects a transition with no reduced-motion block", () => {
    expect(checkCss(".a { transition: color 1s; }")).toEqual(["motion-without-reduced-motion"]);
  });
  it("rejects @keyframes with no reduced-motion block", () => {
    expect(checkCss("@keyframes x { to { opacity: 0; } }")).toEqual(["motion-without-reduced-motion"]);
  });
  it("accepts motion that has the reduced-motion block", () => {
    expect(
      checkCss(".a { animation: x 1s; } @media (prefers-reduced-motion: reduce) { .a { animation: none; } }"),
    ).toEqual([]);
  });
  it("accepts a sheet with no motion", () => {
    expect(checkCss(".a { color: red; }")).toEqual([]);
  });
  it("rejects order and reverse directions, and ignores comments", () => {
    expect(checkCss(".a { order: 2; }")).toEqual(["order"]);
    expect(checkCss(".a { flex-direction: row-reverse; }")).toEqual(["reverse"]);
    expect(checkCss("/* order: 1; row-reverse */ .a { border-color: red; }")).toEqual([]);
  });
});

describe("Trade_UI stylesheets", () => {
  const dir = fileURLToPath(new URL("../../apps/trade-checker/ui/", import.meta.url));
  const sheets = readdirSync(dir).filter((name) => name.endsWith(".css"));

  it("finds the stylesheet", () => {
    expect(sheets).toContain("trade-checker.css");
  });

  it("gives .trade-assumption-link a themed colour and a visited rule", () => {
    const css = stripComments(readFileSync(dir + "trade-checker.css", "utf8"));
    const rule = /\.trade-assumption-link\s*\{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    expect(rule?.[1]).toMatch(/(^|[;\s])color\s*:\s*var\(--hh-[a-z-]+\)/);
    expect(css).toMatch(/\.trade-assumption-link:visited\s*\{[^}]*color\s*:\s*var\(--hh-[a-z-]+\)/);
  });
  it("holds the reduced-motion block and no order or reverse rule", () => {
    for (const name of sheets) {
      const css = readFileSync(dir + name, "utf8");
      expect(checkCss(css), name).toEqual([]);
      expect(REDUCED.test(css), name).toBe(true);
    }
  });
});
