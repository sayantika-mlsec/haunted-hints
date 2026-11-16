import type { ReactNode } from "react";
import type { LessonEngine } from "../engine";
import { useLessonEngine } from "../react";

export function AppRoot({ engine, children }: { engine: LessonEngine; children?: ReactNode }) {
  const { state } = useLessonEngine(engine);
  return (
    <div className="hh-root" lang={state.language}>
      {children}
    </div>
  );
}
