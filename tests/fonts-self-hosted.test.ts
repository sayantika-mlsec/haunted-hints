import { describe, expect, test } from "vitest";
import { readTextFile } from "./helpers/css";

// Requirement 84.1, 84.2, 84.5: both entry files import the six font weights from the @fontsource packages,
// and neither entry file nor index.html names a font host, links to one or imports from one.
//
// Hand-worked: Inter 400, 500, 600 and Space Grotesk 500, 600, 700 are six weights.
// Each is one import line "@fontsource/<family>/latin-<weight>.css", so each entry file holds six such lines.

const entries = [
  ["physics entry", "../apps/physics/src/main.tsx"],
  ["trade entry", "../apps/trade-checker/ui/main.tsx"],
] as const;
const pages = [
  ["physics page", "../apps/physics/index.html"],
  ["trade page", "../apps/trade-checker/index.html"],
] as const;

const WEIGHTS: ReadonlyArray<readonly [string, number]> = [
  ["inter", 400],
  ["inter", 500],
  ["inter", 600],
  ["space-grotesk", 500],
  ["space-grotesk", 600],
  ["space-grotesk", 700],
];

const HOST = /fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|fonts\.bunny\.net|cdn\.fontawesome|cdnjs|unpkg\.com|jsdelivr/i;

describe("self-hosted fonts", () => {
  for (const [name, path] of entries) {
    const text = readTextFile(path, import.meta.url);
    test(`${name} imports the six weights`, () => {
      for (const [family, weight] of WEIGHTS) {
        expect(text).toContain(`import "@fontsource/${family}/latin-${weight}.css";`);
      }
    });
    test(`${name} holds no font host`, () => {
      expect(text).not.toMatch(HOST);
      expect(text).not.toMatch(/@import/);
      expect(text).not.toMatch(/https?:\/\//);
    });
  }
  for (const [name, path] of pages) {
    const text = readTextFile(path, import.meta.url);
    test(`${name} holds no font host, font link or import`, () => {
      expect(text).not.toMatch(HOST);
      expect(text).not.toMatch(/@import/);
      expect(text).not.toMatch(/<link[^>]*(font|stylesheet)/i);
    });
  }
});
