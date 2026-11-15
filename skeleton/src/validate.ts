import { trimWs } from "./parse";
import type { Catalogues, Language, ValidationCode } from "./types";

// ValidationCode (the full union) lives in types.ts and is exported from there.
export interface ValidationError {
  code: ValidationCode;
  path: string;
  key?: string;
  language?: Language;
}

type Loose = Record<string, unknown>;

function isRecord(v: unknown): v is Loose {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): boolean {
  return typeof v === "number" && Number.isFinite(v);
}

function nonEmptyList(v: unknown): v is unknown[] {
  return Array.isArray(v) && v.length > 0;
}

/**
 * Validates a lesson config of unknown shape. Never throws on malformed input
 * and never modifies the config. Paths start at "$" (the Lesson_Config) and
 * name each property and array index, for example "$.problems[0].budget".
 * Errors come out depth first in the declared field order of the config types.
 */
export function validateLesson(config: unknown, catalogues: Catalogues): ValidationError[] {
  void catalogues; 
  const errors: ValidationError[] = [];
  const push = (code: ValidationCode, path: string): void => {
    errors.push({ code, path });
  };
  const root: Loose = isRecord(config) ? config : {};

  for (const phase of ["predict", "observe", "explain"] as const) {
    const content = root[phase];
    const keys = isRecord(content) ? content["keys"] : undefined;
    if (!nonEmptyList(keys)) push("phase-content-empty", `$.${phase}`);
  }

  const problems = root["problems"];
  if (!nonEmptyList(problems)) {
    push("problems-missing", "$");
    return errors;
  }

  const problemIds = new Set<string>();
  problems.forEach((problem, pi) => {
    const pPath = `$.problems[${pi}]`;
    const p: Loose = isRecord(problem) ? problem : {};
    checkId(p["id"], problemIds, `${pPath}.id`, push);

    if (Array.isArray(p["givens"])) {
      p["givens"].forEach((given, gi) => {
        const gPath = `${pPath}.givens[${gi}]`;
        const g: Loose = isRecord(given) ? given : {};
        if (!isFiniteNumber(g["value"])) push("value-not-finite", `${gPath}.value`);
        checkUnit(g["unit"], `${gPath}.unit`, push);
      });
    }

    if (!nonEmptyList(p["assumptionKeys"])) push("assumptions-missing", pPath);

    if (!("budget" in p) || p["budget"] === undefined) {
      push("budget-invalid", pPath);
    } else {
      const b = p["budget"];
      if (typeof b !== "number" || !Number.isInteger(b) || b < 1) {
        push("budget-invalid", `${pPath}.budget`);
      }
    }

    const steps = p["steps"];
    if (!nonEmptyList(steps)) {
      push("steps-missing", pPath);
      return;
    }
    const stepIds = new Set<string>();
    steps.forEach((step, si) => {
      const sPath = `${pPath}.steps[${si}]`;
      const s: Loose = isRecord(step) ? step : {};
      checkId(s["id"], stepIds, `${sPath}.id`, push);

      const answer: Loose = isRecord(s["answer"]) ? s["answer"] : {};
      if (!isFiniteNumber(answer["value"])) push("value-not-finite", `${sPath}.answer.value`);
      checkUnit(answer["unit"], `${sPath}.answer.unit`, push);

      if (Array.isArray(s["misconceptions"])) {
        const mIds = new Set<string>();
        s["misconceptions"].forEach((m, mi) => {
          const mPath = `${sPath}.misconceptions[${mi}]`;
          const mm: Loose = isRecord(m) ? m : {};
          checkId(mm["id"], mIds, `${mPath}.id`, push);
          if (!isFiniteNumber(mm["wrongAnswer"])) push("value-not-finite", `${mPath}.wrongAnswer`);
        });
      }
    });
  });

  return errors;
}

// Reports the second and later occurrence of a string id within one parent.
function checkId(
  id: unknown,
  seen: Set<string>,
  path: string,
  push: (code: ValidationCode, path: string) => void,
): void {
  if (typeof id !== "string") return;
  if (seen.has(id)) push("id-duplicate", path);
  else seen.add(id);
}

function checkUnit(
  unit: unknown,
  path: string,
  push: (code: ValidationCode, path: string) => void,
): void {
  if (typeof unit === "string" && trimWs(unit).length === 0) push("unit-empty", path);
}
