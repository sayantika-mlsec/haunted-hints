import { StrictMode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { sharedCatalogues, translate } from "skeleton";
import type { Language, LessonConfig } from "skeleton";
import { PhysicsApp } from "../../apps/physics/src/app";
import type { PhysicsContent } from "../../apps/physics/src/content-types";
import type { ExploreData } from "../../apps/physics/src/explore/types";
import type { LessonId } from "../../apps/physics/src/start-hash";

export interface AppRenderOptions {
  content: PhysicsContent;
  startHash: string;
  strict: boolean;
}

export interface AppHandle {
  applyTitle: ReturnType<typeof vi.fn>;
  readStartHash: ReturnType<typeof vi.fn>;
}

/**
 * Renders the App with a Hash_Reader spy that returns `startHash` and a title
 * spy that also writes the jsdom `document.title`, as the real writer does.
 */
export function renderPhysicsApp(options: AppRenderOptions): AppHandle {
  const { content, startHash, strict } = options;
  const applyTitle = vi.fn((title: string): void => {
    document.title = title;
  });
  const readStartHash = vi.fn((): string => startHash);
  const app = <PhysicsApp content={content} readStartHash={readStartHash} applyTitle={applyTitle} />;
  render(strict ? <StrictMode>{app}</StrictMode> : app);
  return { applyTitle, readStartHash };
}

const BENGALI_ZERO = 0x09e6;

/** Replaces each Western digit with the Bengali digit of the same value. */
function toBengaliDigits(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    out += code >= 0x30 && code <= 0x39 ? String.fromCharCode(BENGALI_ZERO + (code - 0x30)) : ch;
  }
  return out;
}

function sharedText(key: string, language: Language): string {
  return translate(sharedCatalogues, key, language);
}

function clickButton(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

/**
 * Types the correct answer of one Step into the rendered Practise form, picks
 * its unit and submits. In Bengali the digits are typed as Bengali digits.
 */
export function answerStep(
  lesson: LessonConfig,
  problemId: string,
  stepId: string,
  language: Language,
): void {
  const problem = lesson.problems.find((p) => p.id === problemId);
  const step = problem?.steps.find((s) => s.id === stepId);
  if (step === undefined) throw new Error(`answerStep: no step ${problemId}/${stepId}`);
  const input = document.querySelector("input.hh-input");
  const select = document.querySelector("select.hh-select");
  if (!(input instanceof HTMLInputElement)) throw new Error("answerStep: no answer input");
  const typed = String(step.answer.value);
  fireEvent.change(input, { target: { value: language === "bn" ? toBengaliDigits(typed) : typed } });
  if (select instanceof HTMLSelectElement && step.answer.unit !== null) {
    fireEvent.change(select, { target: { value: step.answer.unit } });
  }
  const form = input.closest("form");
  if (form === null) throw new Error("answerStep: no answer form");
  fireEvent.submit(form);
}

/**
 * Drives the rendered App, which must be at the Predict phase of `slot`, through
 * predict, observe, explain and every Practise Step to the Completed_Screen.
 * The Language is read from the root element.
 */
export function driveLesson(content: PhysicsContent, slot: LessonId): void {
  const lesson = content.lessons[slot];
  const root = document.querySelector(".hh-root");
  const language: Language = root?.getAttribute("lang") === "bn" ? "bn" : "en";
  const data = lesson.predict.data as ExploreData;
  const next = sharedText("ui.phase.next", language);
  fireEvent.click(screen.getAllByRole("radio")[0]);
  clickButton(next);
  clickButton(translate(content.catalogues, data.actionKey, language));
  clickButton(next);
  clickButton(sharedText("ui.phase.start-practise", language));
  for (const problem of lesson.problems) {
    for (const step of problem.steps) {
      answerStep(lesson, problem.id, step.id, language);
      clickButton(sharedText("ui.practise.advance", language));
    }
  }
}
