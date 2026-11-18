// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createLessonEngine, mergeCatalogues, sharedCatalogues } from "skeleton";
import type { LessonConfig, ProblemConfig } from "skeleton";
import { PractisePanel } from "skeleton/react";
import { ASSUMPTION_KEYS } from "../../apps/physics/problems/keys";
import { PROBLEMS } from "../../apps/physics/problems/problems";
import { collectLessonKeys, markerT, physicsKeyCatalogue } from "../fixtures/physics";

afterEach(cleanup);

// A Lesson that holds only `problem`, so Practise opens on it. The texts are
// the marker texts of the fixtures: each key shows as "[key]".
function lessonOf(problem: ProblemConfig): LessonConfig {
  return {
    id: `assumption-${problem.id}`,
    predict: { keys: ["fixture.predict.1"] },
    observe: { keys: ["fixture.observe.1"] },
    explain: { keys: ["fixture.explain.1"] },
    problems: [problem],
  };
}

function renderPractise(problem: ProblemConfig): string {
  const lesson = lessonOf(problem);
  const merged = mergeCatalogues([
    physicsKeyCatalogue([
      ...collectLessonKeys(lesson),
      ...Object.values(ASSUMPTION_KEYS),
    ]),
    sharedCatalogues,
  ]);
  if (!merged.ok) throw new Error("key collision in the assumption fixture catalogues");
  const created = createLessonEngine(lesson, merged.catalogues, "en");
  if (!created.ok) throw new Error(`engine failed to create: ${created.code}`);
  created.engine.nextPhase();
  created.engine.nextPhase();
  created.engine.nextPhase();
  const view = render(
    <PractisePanel
      engine={created.engine}
      catalogues={merged.catalogues}
      lesson={lesson}
      decimalsFor={() => 0}
    />,
  );
  return view.container.textContent ?? "";
}

describe("assumption texts in Practise", () => {
  it("shows both shared texts for the four circuit problems", () => {
    for (const problem of PROBLEMS.filter((p) => p.id !== "energy-1")) {
      const text = renderPractise(problem);
      expect(text, problem.id).toContain(markerT(ASSUMPTION_KEYS.idealBattery));
      expect(text, problem.id).toContain(markerT(ASSUMPTION_KEYS.constantResistance));
      cleanup();
    }
  });

  it("shows only its own text for energy-1 and neither shared text", () => {
    const energy = PROBLEMS.find((p) => p.id === "energy-1");
    if (energy === undefined) throw new Error("no energy-1");
    const text = renderPractise(energy);
    expect(text).toContain(markerT(ASSUMPTION_KEYS.energy1));
    expect(text).not.toContain(markerT(ASSUMPTION_KEYS.idealBattery));
    expect(text).not.toContain(markerT(ASSUMPTION_KEYS.constantResistance));
  });
});
