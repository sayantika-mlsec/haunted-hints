import type { Catalogues, Language, ValidationCode } from "./types";

// ValidationCode (the full union) lives in types.ts and is exported from there.
export interface ValidationError {
  code: ValidationCode;
  path: string;
  key?: string;
  language?: Language;
}

/** Temporary stub. Replaced by the real validator in task 6.1. */
export function validateLesson(config: unknown, catalogues: Catalogues): ValidationError[] {
  void config;
  void catalogues;
  return [];
}
