import { withinTolerance } from "./check";
import { ENGINE_MESSAGE_KEYS } from "./constants";
import { trimWs } from "./parse";
import type { Catalogues, Language, Tolerance, ValidationCode } from "./types";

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
  const errors: ValidationError[] = [];
  const push: Push = (code, path, extra) => {
    errors.push({ code, path, ...extra });
  };
  // key-missing: one error per Language ("en" then "bn") with no non-blank text.
  const checkKey = (key: unknown, path: string): void => {
    if (typeof key !== "string") return;
    for (const language of LANGUAGES) {
      if (!hasText(catalogues, language, key)) push("key-missing", path, { key, language });
    }
  };
  const root: Loose = isRecord(config) ? config : {};

  for (const phase of ["predict", "observe", "explain"] as const) {
    const content = root[phase];
    const keys = isRecord(content) ? content["keys"] : undefined;
    if (!nonEmptyList(keys)) push("phase-content-empty", `$.${phase}`);
    else keys.forEach((k, ki) => checkKey(k, `$.${phase}.keys[${ki}]`));
  }

  const problems = root["problems"];
  if (!nonEmptyList(problems)) push("problems-missing", "$");
  else checkProblems(problems, push, checkKey);

  // The five engine-owned keys come last. The path is the key itself.
  for (const key of ENGINE_MESSAGE_KEYS) {
    for (const language of LANGUAGES) {
      if (!hasText(catalogues, language, key)) push("key-missing", key, { key, language });
    }
  }
  return errors;
}

function checkProblems(
  problems: unknown[],
  push: Push,
  checkKey: (key: unknown, path: string) => void,
): void {
  const problemIds = new Set<string>();
  problems.forEach((problem, pi) => {
    const pPath = `$.problems[${pi}]`;
    const p: Loose = isRecord(problem) ? problem : {};
    checkId(p["id"], problemIds, `${pPath}.id`, push);

    if (Array.isArray(p["givens"])) {
      p["givens"].forEach((given, gi) => {
        const gPath = `${pPath}.givens[${gi}]`;
        const g: Loose = isRecord(given) ? given : {};
        checkKey(g["labelKey"], `${gPath}.labelKey`);
        if (!isFiniteNumber(g["value"])) push("value-not-finite", `${gPath}.value`);
        checkUnit(g["unit"], `${gPath}.unit`, push);
      });
    }

    if (!nonEmptyList(p["assumptionKeys"])) push("assumptions-missing", pPath);
    else p["assumptionKeys"].forEach((k, ki) => checkKey(k, `${pPath}.assumptionKeys[${ki}]`));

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
      checkKey(s["promptKey"], `${sPath}.promptKey`);

      const answer: Loose = isRecord(s["answer"]) ? s["answer"] : {};
      if (!isFiniteNumber(answer["value"])) push("value-not-finite", `${sPath}.answer.value`);
      checkUnit(answer["unit"], `${sPath}.answer.unit`, push);

      // Tolerance: a non-negative finite number; relative needs a non-zero answer.
      const tPath = `${sPath}.tolerance`;
      const tol = s["tolerance"];
      let validTolerance: Tolerance | null = null;
      if (isRecord(tol) && (tol["kind"] === "absolute" || tol["kind"] === "relative")) {
        const field = tol["kind"] === "absolute" ? "value" : "fraction";
        const n = tol[field];
        if (typeof n !== "number" || !Number.isFinite(n) || n < 0) {
          push("tolerance-invalid", `${tPath}.${field}`);
        } else if (tol["kind"] === "relative" && answer["value"] === 0) {
          push("tolerance-invalid", tPath);
        } else {
          validTolerance = tol as unknown as Tolerance;
        }
      } else {
        push("tolerance-invalid", tPath);
      }

      // Hints: present, pairwise distinct, and different from the solution key.
      const solutionKey = s["solutionKey"];
      const seenHints: string[] = [];
      for (const field of ["hint1Key", "hint2Key", "hint3Key"] as const) {
        const hPath = `${sPath}.${field}`;
        const h = s[field];
        if (typeof h !== "string" || h.length === 0) {
          push("hint-missing", hPath);
          continue;
        }
        if (seenHints.includes(h) || h === solutionKey) push("hint-key-reused", hPath);
        seenHints.push(h);
        checkKey(h, hPath);
      }

      if (Array.isArray(s["misconceptions"])) {
        const mIds = new Set<string>();
        s["misconceptions"].forEach((m, mi) => {
          const mPath = `${sPath}.misconceptions[${mi}]`;
          const mm: Loose = isRecord(m) ? m : {};
          checkId(mm["id"], mIds, `${mPath}.id`, push);
          const wrong = mm["wrongAnswer"];
          if (!isFiniteNumber(wrong)) push("value-not-finite", `${mPath}.wrongAnswer`);
          else if (
            validTolerance !== null &&
            isFiniteNumber(answer["value"]) &&
            withinTolerance(wrong as number, answer["value"] as number, validTolerance)
          ) {
            push("misconception-overlaps-correct", `${mPath}.wrongAnswer`);
          }
          checkKey(mm["nameKey"], `${mPath}.nameKey`);
          checkKey(mm["reasonKey"], `${mPath}.reasonKey`);
        });
      }
      checkKey(solutionKey, `${sPath}.solutionKey`);
    });
  });
}

const LANGUAGES: readonly Language[] = ["en", "bn"];

type Push = (code: ValidationCode, path: string, extra?: { key: string; language: Language }) => void;

// True when the merged catalogue has an entry whose text has a non-whitespace character.
function hasText(catalogues: unknown, language: Language, key: string): boolean {
  const cat = isRecord(catalogues) ? catalogues[language] : undefined;
  if (!isRecord(cat) || !Object.prototype.hasOwnProperty.call(cat, key)) return false;
  const entry = cat[key];
  const text = typeof entry === "string" ? entry : isRecord(entry) ? entry["text"] : undefined;
  return typeof text === "string" && /\S/.test(text);
}

// Reports the second and later occurrence of a string id within one parent.
function checkId(
  id: unknown,
  seen: Set<string>,
  path: string,
  push: Push,
): void {
  if (typeof id !== "string") return;
  if (seen.has(id)) push("id-duplicate", path);
  else seen.add(id);
}

function checkUnit(
  unit: unknown,
  path: string,
  push: Push,
): void {
  if (typeof unit === "string" && trimWs(unit).length === 0) push("unit-empty", path);
}
