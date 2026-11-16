// @vitest-environment jsdom
// Render half of Property 3. It lives apart from tests/ui-config.test.ts because
// rendering needs jsdom and that file runs in the node environment.
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import { unitOptions } from "../skeleton/src/ui/practise-config";
import { decimalsFor, makeUiEngine, makeUnitSequenceLesson, toPractise, unitSequences } from "./fixtures/ui";

afterEach(cleanup);

describe("Feature: shared-ui, Property 3: Unit options equal the config strings (render)", () => {
  // Hand-worked: 24,180 problems, every 997th starting at 0 -> ceil(24180 / 997) = 25 samples.
  // Each rendered <select> holds the empty option first, then unitOptions(problem).
  test("the rendered select options are the empty option then the unit list", { timeout: 120_000 }, () => {
    const answerSeqs = unitSequences(1, 3);
    const givenSeqs = unitSequences(0, 3);
    let index = 0;
    let sampled = 0;
    for (const answers of answerSeqs) {
      for (const givens of givenSeqs) {
        if (index++ % 997 !== 0) continue;
        sampled++;
        const lesson = makeUnitSequenceLesson(answers, givens);
        const made = makeUiEngine({ lesson });
        toPractise(made.engine);
        render(
          <PractisePanel
            engine={made.engine}
            catalogues={made.catalogues}
            lesson={made.lesson}
            decimalsFor={decimalsFor}
          />,
        );
        const label = made.catalogues.en["ui.practise.unit-label"] as string;
        const select = screen.getByLabelText(label) as HTMLSelectElement;
        const values = Array.from(select.options).map((o) => o.value);
        const texts = Array.from(select.options).map((o) => o.text);
        const expected = unitOptions(lesson.problems[0]!);
        expect(values[0], JSON.stringify([answers, givens])).toBe("");
        expect(values.slice(1), JSON.stringify([answers, givens])).toEqual(expected);
        expect(texts.slice(1)).toEqual(expected);
        cleanup();
      }
    }
    expect(sampled).toBe(Math.ceil(24_180 / 997));
  });
});
