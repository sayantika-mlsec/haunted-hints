import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { seededStrings } from "../fixtures/physics";
import { startLessonId } from "../../apps/physics/src/start-hash";

const fixedGrid = [
  "",
  "#",
  "#lesson-1",
  "#Lesson-2",
  "#lesson-2 ",
  "lesson-2",
  "#lesson-2/",
  "#lesson-22",
  "#lesson-2?x=1",
  "##lesson-2",
  "#l2",
  "#lesson-2",
];

describe("start-hash", () => {
  it(
    "Feature: physics-app, Property 12: Only the exact hash #lesson-2 starts Lesson_2",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 4.14, 4.15, 4.16
      const inputs = [...fixedGrid, ...seededStrings(12, 200, "#lesson-2/?x= LESON")];
      let checked = 0;
      for (const hash of inputs) {
        expect(startLessonId(hash)).toBe(hash === "#lesson-2" ? "l2" : "l1");
        checked += 1;
      }
      expect(checked).toBeGreaterThan(0);
    },
  );

  it("start-hash.ts has no import", () => {
    const path = fileURLToPath(new URL("../../apps/physics/src/start-hash.ts", import.meta.url));
    const source = readFileSync(path, "utf8");
    expect(source).not.toMatch(/^\s*import\s/m);
    expect(source).not.toMatch(/\bfrom\s+["']/);
  });
});
