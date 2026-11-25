// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { createEngineOrThrow } from "../../apps/physics/src/catalogues";
import { KEYS } from "../../apps/physics/src/keys";
import { HintNote } from "../../apps/physics/src/stage/hint-note";

afterEach(cleanup);

const CONTENT = PHYSICS_CONTENT;
const LESSON = CONTENT.lessons.l1;

function en(key: string): string {
  return translate(CONTENT.catalogues, key, "en");
}

describe("HintNote", () => {
  // Hand-worked (ohm-1, step 1: answer 6 Ω). 0.001 Ω matches no check, so each wrong try
  // moves the hint ladder up one level: try 1 -> hint 1, try 2 -> hint 2, try 3 -> hint 3.
  // The heading is "Lantern: Hint N of 3" with N the engine level; the timing line sits under it.
  it("shows the helper heading with the engine hint level and the timing line", () => {
    const engine = createEngineOrThrow(LESSON, CONTENT.catalogues, "en");
    act(() => {
      for (let i = 0; i < 3; i += 1) engine.nextPhase();
    });
    const view = render(<HintNote engine={engine} catalogues={CONTENT.catalogues} />);
    expect(view.container.querySelector(".hh-physics-hint-note")).toBeNull();

    for (const n of [1, 2, 3]) {
      act(() => {
        engine.submit("0.001", "Ω");
      });
      const heading = view.container.querySelector(".hh-physics-hint-note__heading")?.textContent;
      expect(heading).toBe(
        `${en(KEYS.hint.helper)}: ${en(KEYS.hint.label)} ${n} ${en(KEYS.hint.of)} 3`,
      );
      expect(engine.getState().hintLevel).toBe(n);
      expect(view.container.querySelector(".hh-physics-hint-note__timing")?.textContent).toBe(
        en(KEYS.hint.timing),
      );
    }
  });
});
