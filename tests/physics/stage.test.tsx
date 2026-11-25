// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { createEngineOrThrow } from "../../apps/physics/src/catalogues";
import { KEYS } from "../../apps/physics/src/keys";
import { Stage } from "../../apps/physics/src/stage/stage";
import { stageStatus } from "../../apps/physics/src/stage/stage-model";

afterEach(cleanup);

const CONTENT = PHYSICS_CONTENT;
const LESSON = CONTENT.lessons.l1;

function en(key: string): string {
  return translate(CONTENT.catalogues, key, "en");
}

function renderStage(phaseSteps: number) {
  const engine = createEngineOrThrow(LESSON, CONTENT.catalogues, "en");
  act(() => {
    for (let i = 0; i < phaseSteps; i += 1) engine.nextPhase();
  });
  const view = render(
    <Stage
      engine={engine}
      catalogues={CONTENT.catalogues}
      lesson={LESSON}
      table={CONTENT.circuitTable}
      decimalsFor={CONTENT.decimalsFor}
    />,
  );
  return { engine, view };
}

describe("stageStatus", () => {
  // Hand-worked: lightsOut maps pending -> dark, wrong -> flicker, correct -> lit,
  // revealed -> dark. So the text keys are dark, flicker, lit, revealed, and only
  // the flicker line carries a cause (the matched misconception name, else none).
  it("maps each answer state to the line of the matching bulb look", () => {
    expect(stageStatus("pending", null)).toEqual({ textKey: KEYS.stage.status.dark, causeNameKey: null });
    expect(stageStatus("revealed", null)).toEqual({ textKey: KEYS.stage.status.revealed, causeNameKey: null });
    expect(stageStatus("correct", null)).toEqual({ textKey: KEYS.stage.status.lit, causeNameKey: null });
    expect(stageStatus("wrong", null)).toEqual({ textKey: KEYS.stage.status.flicker, causeNameKey: null });
  });

  it("names the misconception as the cause only while flickering", () => {
    const feedback = { messageKey: null, hintKey: null, misconception: { nameKey: "k.name", reasonKey: "k.reason" } };
    expect(stageStatus("wrong", feedback).causeNameKey).toBe("k.name");
    expect(stageStatus("correct", feedback).causeNameKey).toBeNull();
  });
});

describe("Stage", () => {
  it("renders nothing before the practise phase", () => {
    const { view } = renderStage(0);
    expect(view.container.querySelector(".hh-physics-stage")).toBeNull();
  });

  // Hand-worked (ohm-1, step 1: V = 9 V, I = 1.5 A, R = 9 / 1.5 = 6 Ω):
  //   pending: dark line. Typing 13.5 Ω (9 x 1.5, a product) is wrong and matches the
  //   "multiplied" check, so the line flickers with that cause. Typing 6 Ω is right: lit.
  it("shows caption, circuit and a status line that follows the answer", () => {
    const { engine, view } = renderStage(3);
    const root = view.container;
    expect(root.querySelector(".hh-physics-stage__caption")?.textContent).toBe(en(KEYS.stage.caption));
    const svg = root.querySelector("svg.hh-circuit");
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBeTruthy();
    const status = (): string => root.querySelector(".hh-physics-stage__status")?.textContent ?? "";
    expect(status()).toBe(en(KEYS.stage.status.dark));

    act(() => {
      engine.submit("13.5", "Ω");
    });
    expect(status()).toContain(en(KEYS.stage.status.flicker));
    expect(status()).toContain(en(KEYS.stage.status.cause));
    expect(status()).toContain(en("physics.ohm-1-s1-m1.name"));

    act(() => {
      engine.submit("6", "Ω");
    });
    expect(status()).toBe(en(KEYS.stage.status.lit));
  });
});
