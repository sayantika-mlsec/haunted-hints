import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const css = readFileSync(fileURLToPath(new URL("../skeleton/shell.css", import.meta.url)), "utf8");

describe("shell.css", () => {
  test("the two-column look comes from wrapping: no order rule and no reverse direction", () => {
    expect(css).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(css).not.toContain("-reverse");
    expect(css).toMatch(/flex-wrap:\s*wrap/);
  });
});
