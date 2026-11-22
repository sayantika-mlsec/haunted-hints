import type { RuleError } from "../src/rule-errors";
import { ruleKey } from "../src/rule-errors";

/** The first error of each path, keyed by path. */
export type ErrorMap = ReadonlyMap<string, RuleError>;

export function errorMap(errors: readonly RuleError[]): ErrorMap {
  const map = new Map<string, RuleError>();
  for (const error of errors) {
    if (!map.has(error.path)) map.set(error.path, error);
  }
  return map;
}

/** The translated error text for a path, or null when the path has no error. */
export function errorText(map: ErrorMap, path: string, t: (key: string) => string): string | null {
  const error = map.get(path);
  return error === undefined ? null : t(ruleKey(error.code));
}
