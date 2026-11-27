// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createLessonEngine, mergeCatalogues, sharedCatalogues, translate } from "skeleton";
import type { LessonConfig, ProblemConfig } from "skeleton";
import { PractisePanel } from "skeleton/react";
import { ASSUMPTION_KEYS } from "../../apps/physics/problems/keys";
import { PROBLEMS } from "../../apps/physics/problems/problems";
import { readTextFile } from "../helpers/css";
import { collectLessonKeys, markerT, physicsKeyCatalogue } from "../fixtures/physics";
afterEach(cleanup);
const FOLD_ID = "fold-block";
const PHYSICS_CSS = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
// The exact selectors of task 9.37 that move the givens above the question.
const GIVENS_HEADING = ".hh-practise > h3.hh-subheading:nth-of-type(2)";
const GIVENS_LIST = ".hh-practise > ul:nth-of-type(2)";
function lessonOf(problem: ProblemConfig): LessonConfig {
  return {
    id: `fold-${problem.id}`,
    predict: { keys: ["fixture.predict.1"] },
    observe: { keys: ["fixture.observe.1"] },
    explain: { keys: ["fixture.explain.1"] },
    problems: [problem],
  };
}
function renderFolded(problem: ProblemConfig, open: boolean): HTMLElement {
  const lesson = lessonOf(problem);
  const merged = mergeCatalogues([
    physicsKeyCatalogue([...collectLessonKeys(lesson), ...Object.values(ASSUMPTION_KEYS)]),
    sharedCatalogues,
  ]);
  if (!merged.ok) throw new Error("key collision in the fold fixture catalogues");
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
      assumptionFold={{ open, keepKey: ASSUMPTION_KEYS.idealBattery, id: FOLD_ID }}
    />,
  );
  const panel = view.container.querySelector(".hh-practise");
  if (!(panel instanceof HTMLElement)) throw new Error("no .hh-practise");
  return panel;
}
function visibleText(root: HTMLElement): string {
  const parts: string[] = [];
  const walk = (node: Node): void => {
    if (node instanceof HTMLElement && node.hasAttribute("hidden")) return;
    if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent ?? "");
    node.childNodes.forEach(walk);
  };
  walk(root);
  return parts.join(" ");
}
describe("givens stay above the question with the assumption fold on", () => {
  it("is the same for every problem: the givens are the second h3 and the second ul, before the prompt", () => {
    // The 9.37 rule orders the second h3.hh-subheading and the second ul under .hh-practise as the givens.
    expect(PHYSICS_CSS).toContain(".hh-physics-practise .hh-practise > h3.hh-subheading:nth-of-type(2)");
    expect(PHYSICS_CSS).toContain(".hh-physics-practise .hh-practise > ul:nth-of-type(2)");
    expect(PROBLEMS).toHaveLength(5);
    const givensHeading = translate(sharedCatalogues, "ui.practise.givens", "en");
    for (const problem of PROBLEMS) {
      for (const open of [false, true]) {
        const label = `${problem.id} open=${String(open)}`;
        const panel = renderFolded(problem, open);
        const heading = panel.parentElement?.querySelectorAll(GIVENS_HEADING) ?? [];
        const list = panel.parentElement?.querySelectorAll(GIVENS_LIST) ?? [];
        expect(heading, label).toHaveLength(1);
        expect(list, label).toHaveLength(1);
        expect(heading[0]?.textContent, label).toBe(givensHeading);
        const firstGiven = problem.givens[0];
        expect(firstGiven, label).toBeDefined();
        expect(list[0]?.textContent, label).toContain(markerT(firstGiven!.labelKey));
        expect(list[0]?.children, label).toHaveLength(problem.givens.length);
        const prompt = panel.querySelector(".hh-prompt");
        expect(prompt, label).not.toBeNull();
        // The givens come before the question in the document as well.
        expect(heading[0]!.compareDocumentPosition(prompt!) & Node.DOCUMENT_POSITION_FOLLOWING, label).toBeTruthy();
        expect(list[0]!.compareDocumentPosition(prompt!) & Node.DOCUMENT_POSITION_FOLLOWING, label).toBeTruthy();
        cleanup();
      }
    }
  });
});
describe("no rule can show a hidden assumption block", () => {
  const SHARED_CSS = [
    "../../skeleton/src/ui/ui.css",
    "../../skeleton/theme.css",
    "../../skeleton/shell.css",
    "../../apps/physics/src/physics.css",
  ].map((path) => readTextFile(path, import.meta.url));
  it("no rule sets display on the fold item, its list, or a [hidden] element", () => {
    for (const css of SHARED_CSS) {
      const flat = css.replace(/\/\*[\s\S]*?\*\//g, "");
      for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const selector = m[1]!.trim();
        const sets = /(^|;|\s)display\s*:/.test(m[2]!);
        if (sets) {
          expect(selector, selector).not.toContain("hh-practise__fold");
          expect(selector, selector).not.toContain("[hidden]");
          expect(selector, selector).not.toMatch(/(^|[\s>+~,])(li|ul)(?![\w-])/);
        }
      }
    }
  });
  it("the computed display of every hidden block is none, with all the stylesheets applied", () => {
    const style = document.createElement("style");
    style.textContent = SHARED_CSS.join("\n");
    document.head.appendChild(style);
    try {
      for (const problem of PROBLEMS) {
        const panel = renderFolded(problem, false);
        const block = panel.querySelector(`#${FOLD_ID}`);
        expect(block, problem.id).not.toBeNull();
        expect(block!.hasAttribute("hidden"), problem.id).toBe(true);
        expect(getComputedStyle(block as Element).display, problem.id).toBe("none");
        if (problem.id === "energy-1") {
          const subheadings = panel.querySelectorAll(":scope > h3.hh-subheading");
          expect(getComputedStyle(subheadings[0]!).display, problem.id).toBe("none");
        }
        cleanup();
      }
    } finally {
      style.remove();
    }
  });
  it("closed shows one bullet, open shows two bullets at one indent", () => {
    const problem = PROBLEMS.find((p) => p.id !== "energy-1");
    if (problem === undefined) throw new Error("no problem");
    const closed = renderFolded(problem, false);
    const topList = closed.querySelector(":scope > ul");
    const bullets = (list: Element | null): number =>
      list === null ? 0 : Array.from(list.querySelectorAll("li")).filter((li) => li.querySelector("ul") === null && !li.closest("[hidden]")).length;
    expect(bullets(topList)).toBe(1);
    cleanup();
    const open = renderFolded(problem, true);
    const openList = open.querySelector(":scope > ul");
    expect(bullets(openList)).toBe(2);
    // The wrapper item has no marker; the nested list adds no indent (see physics.css).
    expect(PHYSICS_CSS).toMatch(/\.hh-practise__fold\s*\{\s*list-style:\s*none;/);
    expect(PHYSICS_CSS).toMatch(/\.hh-practise__fold > ul\s*\{\s*margin:\s*0;\s*padding:\s*0;/);
  });
});
describe("assumption fold in Practise", () => {
  it("keeps the ideal-battery text on screen and folds the other text while closed", () => {
    for (const problem of PROBLEMS.filter((p) => p.id !== "energy-1")) {
      const panel = renderFolded(problem, false);
      const shown = visibleText(panel);
      expect(shown, problem.id).toContain(markerT(ASSUMPTION_KEYS.idealBattery));
      expect(shown, problem.id).not.toContain(markerT(ASSUMPTION_KEYS.constantResistance));
      const block = panel.querySelector(`#${FOLD_ID}`);
      expect(block?.hasAttribute("hidden"), problem.id).toBe(true);
      expect(block?.textContent, problem.id).toContain(markerT(ASSUMPTION_KEYS.constantResistance));
      cleanup();
    }
  });
  it("shows every assumption text once the block is open", () => {
    for (const problem of PROBLEMS.filter((p) => p.id !== "energy-1")) {
      const panel = renderFolded(problem, true);
      const shown = visibleText(panel);
      expect(shown, problem.id).toContain(markerT(ASSUMPTION_KEYS.idealBattery));
      expect(shown, problem.id).toContain(markerT(ASSUMPTION_KEYS.constantResistance));
      expect(panel.querySelector(`#${FOLD_ID}`)?.hasAttribute("hidden"), problem.id).toBe(false);
      cleanup();
    }
  });
  it("energy-1: no bare Assumptions heading and no text while closed, all of it once open", () => {
    const energy = PROBLEMS.find((p) => p.id === "energy-1");
    if (energy === undefined) throw new Error("no energy-1");
    const heading = translate(sharedCatalogues, "ui.practise.assumptions", "en");
    const closed = renderFolded(energy, false);
    expect(visibleText(closed)).not.toContain(heading);
    expect(visibleText(closed)).not.toContain(markerT(ASSUMPTION_KEYS.energy1));
    expect(closed.querySelector(`#${FOLD_ID}`)?.textContent).toContain(markerT(ASSUMPTION_KEYS.energy1));
    cleanup();
    const open = renderFolded(energy, true);
    expect(visibleText(open)).toContain(heading);
    expect(visibleText(open)).toContain(markerT(ASSUMPTION_KEYS.energy1));
  });
});
