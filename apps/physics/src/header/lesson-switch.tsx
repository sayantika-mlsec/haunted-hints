import type { ReactNode } from "react";
import { Button } from "skeleton/react";
import { KEYS } from "../keys";
import type { LessonId } from "../start-hash";
const LESSONS: readonly LessonId[] = ["l1", "l2"];
// Same check mark as the language toggle. The skeleton does not export its Icon, so the span is repeated here.
const ICON_CHECK = "\u2713";
export interface LessonSwitchProps {
  readonly t: (key: string) => string;
  readonly slot: LessonId;
  readonly onSelect: (slot: LessonId) => void;
}
/** Two buttons, one per lesson. The open lesson is marked active and does nothing when clicked. */
export function LessonSwitch({ t, slot, onSelect }: LessonSwitchProps): ReactNode {
  return (
    <div role="group" aria-label={t(KEYS.header.lessonSwitchLabel)} className="hh-language hh-physics-lesson-switch">
      {LESSONS.map((id) => {
        const active = slot === id;
        return (
          <Button
            key={id}
            variant={active ? "primary" : "secondary"}
            aria-pressed={active}
            className={active ? "hh-language__button hh-language__button--active" : "hh-language__button"}
            onClick={() => {
              if (!active) onSelect(id);
            }}
          >
            {active ? (
              <span className="hh-icon" aria-hidden="true">
                {ICON_CHECK}
              </span>
            ) : null}
            <span>{t(KEYS.header.lessonNumber[id])}</span>
          </Button>
        );
      })}
    </div>
  );
}

