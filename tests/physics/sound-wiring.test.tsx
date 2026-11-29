// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { sharedCatalogues, translate } from "skeleton";
import type { LessonConfig, ProblemConfig } from "skeleton";
import { playCorrect, playReveal, playSolved, playWarning, playWrong } from "skeleton/tones";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { KEYS } from "../../apps/physics/src/keys";
import type { LessonId } from "../../apps/physics/src/start-hash";
import { answerStep, driveLesson, renderPhysicsApp } from "../helpers/physics-app";

vi.mock("skeleton/tones", async (importOriginal) => {
  const actual = await importOriginal<typeof import("skeleton/tones")>();
  return {
    ...actual,
    playWrong: vi.fn(),
    playCorrect: vi.fn(),
    playSolved: vi.fn(),
    playWarning: vi.fn(),
    playReveal: vi.fn(),
  };
});

const CONTENT = PHYSICS_CONTENT;
const SLOTS: readonly LessonId[] = ["l1", "l2"];

interface Counts {
  wrong: number;
  correct: number;
  solved: number;
  warning: number;
  reveal: number;
}

function counts(): Counts {
  return {
    wrong: vi.mocked(playWrong).mock.calls.length,
    correct: vi.mocked(playCorrect).mock.calls.length,
    solved: vi.mocked(playSolved).mock.calls.length,
    warning: vi.mocked(playWarning).mock.calls.length,
    reveal: vi.mocked(playReveal).mock.calls.length,
  };
}

const SILENT: Counts = { wrong: 0, correct: 0, solved: 0, warning: 0, reveal: 0 };

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  document.title = "";
});

function shared(key: string): string {
  return translate(sharedCatalogues, key, "en");
}

function click(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function startApp(slot: LessonId, strict: boolean): void {
  renderPhysicsApp({ content: CONTENT, startHash: slot === "l2" ? "#lesson-2" : "", strict });
}

function toPractise(slot: LessonId): void {
  const data = CONTENT.lessons[slot].predict.data as { actionKey: string };
  fireEvent.click(screen.getAllByRole("radio")[0]);
  click(shared("ui.phase.next"));
  click(translate(CONTENT.catalogues, data.actionKey, "en"));
  click(shared("ui.phase.next"));
  click(shared("ui.phase.start-practise"));
}

function startPractise(slot: LessonId): void {
  startApp(slot, false);
  toPractise(slot);
  vi.clearAllMocks();
}

function submitText(text: string, unit: string | null): void {
  const input = document.querySelector("input.hh-input");
  const select = document.querySelector("select.hh-select");
  if (!(input instanceof HTMLInputElement)) throw new Error("no answer input");
  fireEvent.change(input, { target: { value: text } });
  if (select instanceof HTMLSelectElement && unit !== null) {
    fireEvent.change(select, { target: { value: unit } });
  }
  const form = input.closest("form");
  if (form === null) throw new Error("no answer form");
  fireEvent.submit(form);
}

function wrongOn(problem: ProblemConfig, stepIndex: number): void {
  submitText("999", problem.steps[stepIndex].answer.unit);
}

function correct(lesson: LessonConfig, problem: ProblemConfig, stepIndex: number): void {
  answerStep(lesson, problem.id, problem.steps[stepIndex].id, "en");
}

function advance(): void {
  click(shared("ui.practise.advance"));
}

// Four wrong answers on one step walk the ladder: hint 1, hint 2, hint 3, then the step is shown.
// The Demo budget is 5, so one wrong try is left for the next step.
function revealFirstStep(problem: ProblemConfig): void {
  for (let i = 0; i < 4; i += 1) wrongOn(problem, 0);
  expect(document.querySelector(".hh-result .hh-revealed")).not.toBeNull();
}

describe("sound wiring: nothing plays without a submit", () => {
  for (const slot of SLOTS) {
    it(`${slot}: render, phase changes and advance play nothing`, () => {
      startApp(slot, false);
      expect(counts()).toEqual(SILENT);
      toPractise(slot);
      expect(counts()).toEqual(SILENT);
      const lesson = CONTENT.lessons[slot];
      correct(lesson, lesson.problems[0], 0);
      vi.clearAllMocks();
      advance();
      expect(counts()).toEqual(SILENT);
    });
  }

  it("language change plays nothing", () => {
    startPractise("l1");
    const button = document.querySelector('.hh-language button[lang="bn"]');
    if (button === null) throw new Error("no language button");
    fireEvent.click(button);
    expect(counts()).toEqual(SILENT);
  });

  it("rejected input plays nothing", () => {
    startPractise("l1");
    const unit = CONTENT.lessons.l1.problems[0].steps[0].answer.unit;
    submitText("", unit);
    submitText("abc", unit);
    expect(counts()).toEqual(SILENT);
  });
});

for (const slot of SLOTS) {
  describe(`sound wiring: ${slot}`, () => {
    const lesson = CONTENT.lessons[slot];
    const problem = lesson.problems[0];
    const last = problem.steps.length - 1;

    it("a wrong answer plays the wrong sound only", () => {
      startPractise(slot);
      wrongOn(problem, 0);
      expect(counts()).toEqual({ ...SILENT, wrong: 1 });
    });

    it("a wrong answer that shows the step plays the reveal sound in place of the wrong sound", () => {
      startPractise(slot);
      revealFirstStep(problem);
      // Four wrong answers: three wrong sounds, and the fourth shows the step, so it plays the reveal sound instead.
      expect(counts()).toEqual({ ...SILENT, wrong: 3, reveal: 1 });
    });

    it("a wrong answer that uses the last try and ends the problem plays the reveal sound in place of the wrong sound", () => {
      startPractise(slot);
      revealFirstStep(problem);
      advance();
      // Budget 5, 4 used: the fifth wrong answer empties it and the problem ends. Its shown steps play
      // the reveal sound once, so the reveal count is 1 + 1 = 2 and the wrong count stays 3.
      wrongOn(problem, 1);
      expect(counts()).toEqual({ ...SILENT, wrong: 3, reveal: 2 });
    });

    it("a correct step that is not the last plays the correct sound only", () => {
      startPractise(slot);
      correct(lesson, problem, 0);
      expect(counts()).toEqual({ ...SILENT, correct: 1 });
    });

    it("the correct last step with no step shown plays the solved sound only", () => {
      startPractise(slot);
      for (let i = 0; i < last; i += 1) {
        correct(lesson, problem, i);
        advance();
      }
      vi.clearAllMocks();
      correct(lesson, problem, last);
      expect(counts()).toEqual({ ...SILENT, solved: 1 });
    });

    it("the correct last step after a shown step plays the correct sound only", () => {
      startPractise(slot);
      revealFirstStep(problem);
      advance();
      for (let i = 1; i < last; i += 1) {
        correct(lesson, problem, i);
        advance();
      }
      vi.clearAllMocks();
      correct(lesson, problem, last);
      // One step shown, so stepsRevealed is 1 and the problem does not count as solved.
      expect(counts()).toEqual({ ...SILENT, correct: 1 });
    });
  });
}

describe("sound wiring: strict mode and a new engine", () => {
  it("under strict mode one wrong answer and one correct step each sound once", () => {
    startApp("l1", true);
    toPractise("l1");
    vi.clearAllMocks();
    const lesson = CONTENT.lessons.l1;
    const problem = lesson.problems[0];
    wrongOn(problem, 0);
    expect(counts()).toEqual({ ...SILENT, wrong: 1 });
    vi.clearAllMocks();
    correct(lesson, problem, 0);
    expect(counts()).toEqual({ ...SILENT, correct: 1 });
  });

  it("after Start Lesson 2 each submit sounds once, with no sound from the old engine", () => {
    startApp("l1", true);
    driveLesson(CONTENT, "l1");
    vi.clearAllMocks();
    click(translate(CONTENT.catalogues, KEYS.completed.startLesson2, "en"));
    expect(counts()).toEqual(SILENT);
    toPractise("l2");
    vi.clearAllMocks();
    const lesson = CONTENT.lessons.l2;
    const problem = lesson.problems[0];
    wrongOn(problem, 0);
    expect(counts()).toEqual({ ...SILENT, wrong: 1 });
    vi.clearAllMocks();
    correct(lesson, problem, 0);
    expect(counts()).toEqual({ ...SILENT, correct: 1 });
  });
});
