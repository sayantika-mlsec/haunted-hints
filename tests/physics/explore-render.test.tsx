// @vitest-environment jsdom
import { useState } from "react";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PredictionGroup } from "../../apps/physics/src/explore/prediction-group";
import { makeExploreFixture } from "../fixtures/physics";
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
