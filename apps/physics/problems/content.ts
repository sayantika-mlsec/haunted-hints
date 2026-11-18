import { sharedCatalogues } from "skeleton";
import { mergeOrThrow, PHYSICS_CATALOGUES } from "../src/catalogues";
import type { PhysicsContent } from "../src/content-types";
import { makeDecimalsFor } from "../src/decimals";
import { CIRCUIT_TABLE } from "./circuit-table";
import { DECIMALS_TABLE } from "./decimals-table";
import { LESSON_1 } from "./lesson-1";
import { LESSON_2 } from "./lesson-2";

/** The real content of the Physics app, handed to `PhysicsApp` by `main.tsx`. */
export const PHYSICS_CONTENT: PhysicsContent = {
  lessons: { l1: LESSON_1, l2: LESSON_2 },
  catalogues: mergeOrThrow([sharedCatalogues, PHYSICS_CATALOGUES]),
  circuitTable: CIRCUIT_TABLE,
  decimalsFor: makeDecimalsFor(DECIMALS_TABLE),
};
