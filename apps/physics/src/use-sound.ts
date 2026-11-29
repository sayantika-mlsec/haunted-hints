import { useEffect } from "react";
import type { LessonEngine } from "skeleton";
import { playCorrect, playSolved, playWrong } from "skeleton/tones";

/**
 * Plays one sound per submit, from the engine events of the current engine.
 * - answer-wrong plays the wrong sound only.
 * - answer-correct is held as pending. If the same submit also ends the problem as
 *   completed with no step revealed, the solved sound plays. Otherwise the state
 *   notification that follows all events of the submit plays the correct sound.
 * Nothing else plays. One subscription lives at a time: the effect unsubscribes in
 * cleanup and subscribes again when the engine changes.
 */
export function useSound(engine: LessonEngine): void {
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
    // The flush of the remainder: runs once after all events of a committed state.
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
