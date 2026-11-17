export type LessonId = "l1" | "l2";

/** Returns "l2" only for the exact hash "#lesson-2"; every other value gives "l1". */
export function startLessonId(hash: string): LessonId {
  return hash === "#lesson-2" ? "l2" : "l1";
}
