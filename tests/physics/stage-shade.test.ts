import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
// Task 10.8, Requirement 88.6: the shade is one empty, hidden decoration element in the Stage.
const source = readFileSync(fileURLToPath(new URL("../../apps/physics/src/stage/stage.tsx", import.meta.url)), "utf8");
it("stage.tsx draws one empty aria-hidden shade element", () => {
  expect(source.match(/hh-physics-stage__shade/g)).toHaveLength(1);
  expect(source).toContain('<div className="hh-physics-stage__shade" aria-hidden="true" />');
});
