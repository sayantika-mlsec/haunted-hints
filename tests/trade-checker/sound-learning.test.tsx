// @vitest-environment jsdom
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { createLessonEngine } from "skeleton";
import type { LessonConfig, LessonEngine } from "skeleton";
import { playCorrect, playReveal, playSolved, playWarning, playWrong } from "skeleton/tones";
import { buildMinimalLesson } from "../../apps/trade-checker/src/learn/minimal";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { useLearningSounds } from "../../apps/trade-checker/ui/use-learning-sounds";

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

interface Counts {
  wrong: number;
  correct: number;
  solved: number;
  warning: number;
  reveal: number;
}

const counts = (): Counts => ({
  wrong: vi.mocked(playWrong).mock.calls.length,
  correct: vi.mocked(playCorrect).mock.calls.length,
  solved: vi.mocked(playSolved).mock.calls.length,
  warning: vi.mocked(playWarning).mock.calls.length,
  reveal: vi.mocked(playReveal).mock.calls.length,
});

const SILENT: Counts = { wrong: 0, correct: 0, solved: 0, warning: 0, reveal: 0 };

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

// The Minimal_Lesson has one step. Its answer is 1 with no unit. This lesson adds a second step.
function twoStepLesson(): LessonConfig {
  const base = buildMinimalLesson();
  const problem = base.problems[0];
  const first = problem.steps[0];
  return { ...base, problems: [{ ...problem, steps: [first, { ...first, id: "minimal-step-2" }] }] };
}

function practiseEngine(lesson: LessonConfig): LessonEngine {
  const created = createLessonEngine(lesson, STATIC_CATALOGUES, "en");
  if (!created.ok) throw new Error("engine creation failed");
  return created.engine;
}

function toPractise(engine: LessonEngine): void {
  engine.nextPhase();
  engine.nextPhase();
  engine.nextPhase();
  expect(engine.getState().phase).toBe("practise");
}

function Probe({ engine }: { engine: LessonEngine }): null {
  useLearningSounds(engine);
  return null;
}

const RIGHT = "1";
const WRONG = "2";

describe("learning sounds: one sound per submit", () => {
  it("a wrong answer plays the wrong sound only", () => {
    const engine = practiseEngine(twoStepLesson());
    render(<Probe engine={engine} />);
    toPractise(engine);
    engine.submit(WRONG, null);
    expect(counts()).toEqual({ ...SILENT, wrong: 1 });
  });

  it("the correct last step with no step shown plays the solved sound only", () => {
    const engine = practiseEngine(buildMinimalLesson());
    render(<Probe engine={engine} />);
    toPractise(engine);
    engine.submit(RIGHT, null);
    expect(counts()).toEqual({ ...SILENT, solved: 1 });
  });

  it("a correct step that is not the last plays the correct sound only", () => {
    const engine = practiseEngine(twoStepLesson());
    render(<Probe engine={engine} />);
    toPractise(engine);
    engine.submit(RIGHT, null);
    expect(counts()).toEqual({ ...SILENT, correct: 1 });
  });

  it("the correct last step after a shown step plays the correct sound only", () => {
    const engine = practiseEngine(twoStepLesson());
    render(<Probe engine={engine} />);
    toPractise(engine);
    // Four wrong answers walk the ladder: hint 1, hint 2, hint 3, then the step is shown (budget 5).
    for (let i = 0; i < 4; i += 1) engine.submit(WRONG, null);
    expect(engine.getState().stepStatus[0]).toBe("revealed");
    engine.advance();
    vi.clearAllMocks();
    engine.submit(RIGHT, null);
    // stepsRevealed is 1, so the problem ended as completed but does not count as solved.
    expect(engine.getState().stepStatus).toEqual(["revealed", "solved"]);
    expect(counts()).toEqual({ ...SILENT, correct: 1 });
  });

  it("rejected input plays nothing", () => {
    const engine = practiseEngine(twoStepLesson());
    render(<Probe engine={engine} />);
    toPractise(engine);
    engine.submit("", null);
    engine.submit("abc", null);
    expect(counts()).toEqual(SILENT);
  });

  it("render, phase changes and advance play nothing", () => {
    const engine = practiseEngine(twoStepLesson());
    render(<Probe engine={engine} />);
    expect(counts()).toEqual(SILENT);
    toPractise(engine);
    expect(counts()).toEqual(SILENT);
    engine.submit(RIGHT, null);
    vi.clearAllMocks();
    engine.advance();
    expect(counts()).toEqual(SILENT);
  });

  it("a language change plays nothing", () => {
    const engine = practiseEngine(twoStepLesson());
    render(<Probe engine={engine} />);
    toPractise(engine);
    engine.setLanguage("bn");
    expect(counts()).toEqual(SILENT);
  });

  it("an engine loaded after the first one plays nothing on load", () => {
    const first = practiseEngine(twoStepLesson());
    const view = render(<Probe engine={first} />);
    const second = practiseEngine(twoStepLesson());
    view.rerender(<Probe engine={second} />);
    expect(counts()).toEqual(SILENT);
  });
});

describe("learning sounds: subscriptions", () => {
  it("unsubscribes on cleanup and subscribes again when the engine changes", () => {
    const first = practiseEngine(twoStepLesson());
    const second = practiseEngine(twoStepLesson());
    toPractise(first);
    toPractise(second);
    const view = render(<Probe engine={first} />);
    first.submit(WRONG, null);
    expect(counts()).toEqual({ ...SILENT, wrong: 1 });

    view.rerender(<Probe engine={second} />);
    vi.clearAllMocks();
    first.submit(WRONG, null);
    expect(counts()).toEqual(SILENT);
    second.submit(WRONG, null);
    expect(counts()).toEqual({ ...SILENT, wrong: 1 });

    view.unmount();
    vi.clearAllMocks();
    second.submit(WRONG, null);
    expect(counts()).toEqual(SILENT);
  });

  it("holds one event subscription and one state subscription at a time", () => {
    const off = { events: vi.fn(), state: vi.fn() };
    const fake = {
      subscribe: vi.fn(() => off.events),
      subscribeState: vi.fn(() => off.state),
    } as unknown as LessonEngine;
    const view = render(<Probe engine={fake} />);
    expect(vi.mocked(fake.subscribe)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fake.subscribeState)).toHaveBeenCalledTimes(1);
    view.rerender(<Probe engine={fake} />);
    expect(vi.mocked(fake.subscribe)).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(off.events).toHaveBeenCalledTimes(1);
    expect(off.state).toHaveBeenCalledTimes(1);
  });

  it("under strict mode every mount is matched by an unsubscribe and one submit sounds once", () => {
    const engine = practiseEngine(twoStepLesson());
    render(
      <StrictMode>
        <Probe engine={engine} />
      </StrictMode>,
    );
    toPractise(engine);
    act(() => {
      engine.submit(WRONG, null);
    });
    expect(counts()).toEqual({ ...SILENT, wrong: 1 });
    vi.clearAllMocks();
    act(() => {
      engine.submit(RIGHT, null);
    });
    expect(counts()).toEqual({ ...SILENT, correct: 1 });
  });

  it("under strict mode a solved problem sounds the solved sound once", () => {
    const engine = practiseEngine(buildMinimalLesson());
    render(
      <StrictMode>
        <Probe engine={engine} />
      </StrictMode>,
    );
    toPractise(engine);
    act(() => {
      engine.submit(RIGHT, null);
    });
    expect(counts()).toEqual({ ...SILENT, solved: 1 });
  });
});
