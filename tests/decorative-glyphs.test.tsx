// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../apps/trade-checker/ui/catalogues";
import { MarketToggle } from "../apps/trade-checker/ui/market-toggle";
import { PhysicsHeader } from "../apps/physics/src/header/physics-header";
import { PHYSICS_CONTENT } from "../apps/physics/problems/content";
import { createEngineOrThrow } from "../apps/physics/src/catalogues";

afterEach(cleanup);

const CHECK_MARKS = /[\u2713\u2714\u2705\u2611]/;

describe("Trade market button (Requirement 60.3, 60.4, 60.7)", () => {
  it("names the selected button without the check mark, and keeps it in the text", () => {
    const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
    render(<MarketToggle profile="india-stock-delivery" onSelect={vi.fn()} t={t} />);
    // Selected button: the "✓ " sits in an aria-hidden span, so the name is the label alone.
    const selected = screen.getByRole("button", { pressed: true });
    expect(selected.textContent).toBe("✓ India ₹");
    expect(screen.getByRole("button", { name: "India ₹", pressed: true })).toBe(selected);
    expect(screen.queryAllByRole("button", { name: CHECK_MARKS })).toHaveLength(0);
  });
});

describe("Physics progress strip (Requirement 60.8, 60.10)", () => {
  // Phase "practise" is the fourth step, so the three steps before it are done: 3 finished steps.
  for (const language of ["en", "bn"] as const satisfies readonly Language[]) {
    it(`announces each finished step once as the text of step-done in ${language}`, () => {
      const lesson = PHYSICS_CONTENT.lessons.l1;
      const engine = createEngineOrThrow(lesson, PHYSICS_CONTENT.catalogues, language);
      act(() => {
        engine.nextPhase();
        engine.nextPhase();
        engine.nextPhase();
      });
      render(<PhysicsHeader engine={engine} catalogues={PHYSICS_CONTENT.catalogues} lesson={lesson} slot="l1" only="steps" />);
      const done = translate(PHYSICS_CONTENT.catalogues, "physics.header.step-done", language);
      const strip = screen.getByRole("list");
      const finished = strip.querySelectorAll(".hh-physics-steps__item--done");
      expect(finished.length).toBe(3);
      for (const item of Array.from(finished)) {
        expect(within(item as HTMLElement).getAllByRole("img", { name: done })).toHaveLength(1);
      }
      expect(within(strip).getAllByRole("img", { name: done })).toHaveLength(finished.length);
      expect(within(strip).queryAllByRole("img", { name: CHECK_MARKS })).toHaveLength(0);
      for (const el of Array.from(strip.querySelectorAll("[aria-label]"))) {
        expect(el.getAttribute("aria-label") ?? "").not.toMatch(CHECK_MARKS);
      }
    });
  }
});
