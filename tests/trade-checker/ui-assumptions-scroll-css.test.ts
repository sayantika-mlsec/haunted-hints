import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const path = fileURLToPath(new URL("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));
const css = readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

// Side by side from 68rem: Stage 23.75rem + Card 38.75rem + gap 1.5rem = 64rem, plus 4rem window margin
// (2rem each side) = 68rem. In px: 380 + 620 + 24 = 1024, plus 64 = 1088 = 68 x 16.
const QUERY = "@media (min-width: 68rem)";

function mediaBody(): string {
  const start = css.indexOf(QUERY);
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i += 1) {
    if (css[i] === "{") depth += 1;
    if (css[i] === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(css.indexOf("{", start) + 1, i);
    }
  }
  throw new Error("unclosed media query");
}

describe("Assumptions list scroll rule", () => {
  // 24rem = 24 x 16 = 384px. 10 entries of about 60px each = 600px tall,
  // 384px visible, 600 - 384 = 216px scrolls.
  it("sets max-height 24rem and overflow-y auto inside the side-by-side query only", () => {
    const inside = mediaBody();
    expect(inside).toContain(".trade-assumptions-scroll");
    expect(inside).toContain("max-height: 24rem");
    expect(inside).toContain("overflow-y: auto");
    const outside = css.replace(inside, "");
    expect(outside).not.toContain("max-height: 24rem");
    expect(outside).not.toMatch(/overflow-y\s*:\s*auto/);
  });
});
