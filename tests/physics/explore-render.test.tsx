// @vitest-environment jsdom
import { useState } from "react";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PredictionGroup } from "../../apps/physics/src/explore/prediction-group";
import { displayNumber, translate } from "skeleton";
import { computeExplore } from "../../apps/physics/src/explore/compute";
import { ResultLine } from "../../apps/physics/src/explore/result-line";
import { ResultTable } from "../../apps/physics/src/explore/result-table";
import { KEYS } from "../../apps/physics/src/keys";
import { collectStructuralKeys, makeExploreFixture, physicsKeyCatalogue } from "../fixtures/physics";
import type { LessonId } from "../../apps/physics/src/start-hash";

afterEach(cleanup);

function optionsOf(slot: LessonId): { id: string; label: string }[] {
  return makeExploreFixture(slot).options.map((o) => ({ id: o.id, label: "[" + o.labelKey + "]" }));
}

function Harness(props: { slot: LessonId; onChange: (id: string) => void }): ReactNode {
  const [value, setValue] = useState<string | null>(null);
  return (
    <PredictionGroup
      legend="[legend]"
      options={optionsOf(props.slot)}
      value={value}
      onChange={(id) => {
        setValue(id);
        props.onChange(id);
      }}
    />
  );
}

describe("PredictionGroup [fixture]", () => {
  it("renders 4 radios for Lesson 1 and 3 for Lesson 2", () => {
    const first = render(<Harness slot="l1" onChange={() => undefined} />);
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    first.unmount();
    render(<Harness slot="l2" onChange={() => undefined} />);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("has a legend, accessible names, and no link", () => {
    const { container } = render(<Harness slot="l1" onChange={() => undefined} />);
    expect(screen.getByRole("group", { name: "[legend]" })).toBeTruthy();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio.getAttribute("id")).toBeTruthy();
    }
    const options = makeExploreFixture("l1").options;
    for (const o of options) {
      expect(screen.getByRole("radio", { name: "[" + o.labelKey + "]" })).toBeTruthy();
    }
    expect(container.querySelector("a")).toBeNull();
  });

  it("checks no radio at first", () => {
    render(<Harness slot="l1" onChange={() => undefined} />);
    for (const radio of screen.getAllByRole("radio")) {
      expect((radio as HTMLInputElement).checked).toBe(false);
    }
  });

  it("calls onChange with the id and keeps only the last choice", () => {
    const spy = vi.fn();
    render(<Harness slot="l1" onChange={spy} />);
    const options = makeExploreFixture("l1").options;
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    fireEvent.click(radios[1]);
    expect(spy).toHaveBeenLastCalledWith(options[1].id);
    fireEvent.click(radios[2]);
    expect(spy).toHaveBeenLastCalledWith(options[2].id);
    expect(radios.map((r) => r.checked)).toEqual([false, false, true, false]);
  });

  it("gives every option a different id and one shared name", () => {
    render(<Harness slot="l1" onChange={() => undefined} />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    const ids = radios.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(radios.map((r) => r.name)).size).toBe(1);
    const fixtureIds = makeExploreFixture("l1").options.map((o) => o.id);
    expect(new Set(fixtureIds).size).toBe(fixtureIds.length);
  });
});

// ---------------------------------------------------------------------------
// ResultTable and ResultLine
// ---------------------------------------------------------------------------

function fixtureCatalogues(slot: LessonId) {
  const data = makeExploreFixture(slot);
  const keys = [
    ...collectStructuralKeys(),
    ...data.options.map((o) => o.labelKey),
    ...data.outputs.map((o) => o.labelKey),
  ];
  return physicsKeyCatalogue(keys);
}

const decimalsFor = (id: string): number => (id.length > 0 ? 1 : 0);

function translator(slot: LessonId, language: "en" | "bn"): (key: string) => string {
  const catalogues = fixtureCatalogues(slot);
  return (key: string) => translate(catalogues, key, language);
}

describe("ResultTable [fixture]", () => {
  it("shows one row per output with displayNumber values and units", () => {
    // Lesson 1 with 6 V and 3 Ω: voltage 6 V -> 2 x 6 = 12 V; current 6 / 3 = 2 A -> 12 / 3 = 4 A.
    const data = makeExploreFixture("l1");
    const values = computeExplore("l1", data);
    const t = translator("l1", "en");
    const { container } = render(<ResultTable data={data} values={values} t={t} decimalsFor={decimalsFor} />);
    const rows = Array.from(container.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(2);
    const cells = rows.map((row) => Array.from(row.querySelectorAll("td")).map((c) => c.textContent));
    expect(cells[0]).toEqual([displayNumber(6, 1) + " V", displayNumber(12, 1) + " V"]);
    expect(cells[1]).toEqual([displayNumber(2, 1) + " A", displayNumber(4, 1) + " A"]);
    const heads = Array.from(container.querySelectorAll("thead th")).map((h) => h.textContent);
    expect(heads).toEqual([
      t(KEYS.result.columnQuantity),
      t(KEYS.result.columnBefore),
      t(KEYS.result.columnAfter),
    ]);
  });

  it("has one row per output in Lesson 2", () => {
    const data = makeExploreFixture("l2");
    const values = computeExplore("l2", data);
    const { container } = render(
      <ResultTable data={data} values={values} t={translator("l2", "en")} decimalsFor={decimalsFor} />,
    );
    expect(container.querySelectorAll("tbody tr")).toHaveLength(data.outputs.length);
  });
});

describe("ResultLine [fixture]", () => {
  function lineParts(slot: LessonId, prediction: string, language: "en" | "bn"): string[] {
    const data = makeExploreFixture(slot);
    const values = computeExplore(slot, data);
    const { container } = render(
      <ResultLine
        slot={slot}
        data={data}
        values={values}
        prediction={prediction}
        t={translator(slot, language)}
        decimalsFor={decimalsFor}
      />,
    );
    const line = container.querySelector("p.hh-physics-result-line");
    expect(line).not.toBeNull();
    return Array.from((line as Element).querySelectorAll("span")).map((s) => (s.textContent ?? "").trim());
  }

  it("has the parts in order, in en and bn, with the summary label before the numbers", () => {
    // Lesson 1 summary is the current: 6 / 3 = 2 A before, 12 / 3 = 4 A after.
    const data = makeExploreFixture("l1");
    const summary = data.outputs[1];
    const option = data.options[2];
    for (const language of ["en", "bn"] as const) {
      const t = translator("l1", language);
      cleanup();
      const parts = lineParts("l1", option.id, language);
      expect(parts).toEqual([
        t(KEYS.result.linePredicted),
        t(option.labelKey),
        t(KEYS.result.lineObserved),
        t(summary.labelKey),
        displayNumber(2, 1) + " A",
        t(KEYS.result.lineTo),
        displayNumber(4, 1) + " A",
        t(KEYS.result.lineMatch),
      ]);
    }
  });

  it("chooses match from the Outcome_Function", () => {
    const l1 = makeExploreFixture("l1");
    const matchText = translator("l1", "en")(KEYS.result.lineMatch);
    const noMatchText = translator("l1", "en")(KEYS.result.lineNoMatch);
    // ratio 2 option matches (4 / 2 = 2); the ratio 0.5 option does not.
    expect(lineParts("l1", l1.options[2].id, "en").at(-1)).toBe(matchText);
    cleanup();
    expect(lineParts("l1", l1.options[0].id, "en").at(-1)).toBe(noMatchText);
    cleanup();
    // Lesson 2: power of the first bulb is 36 / 6 = 6 W before and after, so "same" matches.
    const l2 = makeExploreFixture("l2");
    expect(lineParts("l2", l2.options[1].id, "en").at(-1)).toBe(matchText);
    cleanup();
    expect(lineParts("l2", l2.options[0].id, "en").at(-1)).toBe(noMatchText);
  });

  it("uses no scoring word in the keys of the line", () => {
    const scoring = /\b(wrong|incorrect|mistake|fail)\b/i;
    for (const slot of ["l1", "l2"] as const) {
      const data = makeExploreFixture(slot);
      const keys = [
        KEYS.result.linePredicted,
        KEYS.result.lineObserved,
        KEYS.result.lineTo,
        KEYS.result.lineMatch,
        KEYS.result.lineNoMatch,
        ...data.options.map((o) => o.labelKey),
        ...data.outputs.map((o) => o.labelKey),
      ];
      for (const language of ["en", "bn"] as const) {
        const t = translator(slot, language);
        for (const key of keys) {
          expect(scoring.test(key)).toBe(false);
          expect(scoring.test(t(key))).toBe(false);
        }
      }
    }
  });

  it("takes every number from displayNumber", () => {
    const parts = lineParts("l2", makeExploreFixture("l2").options[1].id, "en");
    // 6 V across 6 Ω gives 6 x 6 / 6 = 6 W before and after.
    expect(parts[4]).toBe(displayNumber(6, 1) + " W");
    expect(parts[6]).toBe(displayNumber(6, 1) + " W");
  });
});
