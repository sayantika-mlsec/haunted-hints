import { useEffect } from "react";
import type { LessonEngine } from "skeleton";
import { playCorrect, playSolved, playWrong } from "skeleton/tones";

/**
 * Plays one sound per learning submit, from the engine events of the current engine.
 * Engine order for one submit: answer-correct, then problem-ended (only when the last step is
 * resolved), then one state notification after all events.
 * - answer-wrong plays the wrong sound only.
 * - answer-correct is held as pending. If the same submit also ends the problem as completed with
 *   no step revealed, the solved sound plays. Otherwise the state notification plays the correct sound.
 * Rejected input, load, advance, phase change and language change raise none of these events.
 * One subscription lives at a time: cleanup unsubscribes, and a new engine subscribes again.
 */
export function useLearningSounds(engine: LessonEngine): void {
  useEffect(() => {
    let pending = false;
    const offEvents = engine.subscribe((event) => {
      if (event.type === "answer-wrong") {
        playWrong();
        return;
      }
      if (event.type === "answer-correct") {
        pending = true;
        return;
      }
      if (
        event.type === "problem-ended" &&
        pending &&
        event.endReason === "completed" &&
        event.stepsRevealed === 0
      ) {
        pending = false;
        playSolved();
      }
    });
    const offState = engine.subscribeState(() => {
      if (!pending) return;
      pending = false;
      playCorrect();
    });
    return () => {
      offEvents();
      offState();
    };
  }, [engine]);
}
