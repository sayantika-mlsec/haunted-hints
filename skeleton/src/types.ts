export type Language = "en" | "bn";
export type Phase = "predict" | "observe" | "explain" | "practise" | "completed";
export type AnswerState = "pending" | "wrong" | "correct" | "revealed";
export type Tolerance =
  | { kind: "absolute"; value: number }
  | { kind: "relative"; fraction: number };

export interface PhaseContent {
  keys: string[];
  data?: unknown;
}

export interface GivenValue {
  id: string;
  labelKey: string;
  value: number;
  unit: string | null;
}

export interface MisconceptionCheck {
  id: string;
  wrongAnswer: number;
  nameKey: string;
  reasonKey: string;
}

export interface StepConfig {
  id: string;
  promptKey: string;
  answer: { value: number; unit: string | null };
  tolerance: Tolerance;
  hint1Key: string;
  hint2Key: string;
  hint3Key: string;
  misconceptions: MisconceptionCheck[];
  solutionKey: string;
}

export type CorrectAnswer = StepConfig["answer"];

export interface ProblemConfig {
  id: string;
  problemType: string;
  givens: GivenValue[];
  assumptionKeys: string[];
  budget: number;
  steps: StepConfig[];
}

export interface LessonConfig {
  id: string;
  predict: PhaseContent;
  observe: PhaseContent;
  explain: PhaseContent;
  problems: ProblemConfig[];
}

export type CatalogueEntry =
  | string
  | { text: string; review: "needs-review" | "reviewed" };
export type Catalogue = Record<string, CatalogueEntry>;
export type Catalogues = Record<Language, Catalogue>;

export interface Feedback {
  hintKey: string | null;
  misconception: { nameKey: string; reasonKey: string } | null;
  messageKey: string | null;
}

export interface State {
  language: Language;
  phase: Phase;
  problemId: string | null;
  stepId: string | null;
  stepIndex: number | null;
  hintLevel: number | null;
  budgetRemaining: number | null;
  budget: number | null;
  answerState: AnswerState | null;
  feedback: Feedback | null;
  stepStatus: ("unresolved" | "solved" | "revealed")[];
}

export type Command =
  | { type: "submit"; text: string; unit: string | null }
  | { type: "advance" }
  | { type: "nextPhase" }
  | { type: "setLanguage"; language: string };

export type AnswerOutcome =
  | { kind: "correct" }
  | {
      kind: "rejected";
      reason: "empty-input" | "not-a-number" | "out-of-range" | "unit-missing";
      messageKey: string;
    }
  | {
      kind: "wrong";
      reason: "incorrect-value" | "unit-mismatch";
      messageKey: string | null;
      misconception: { id: string; nameKey: string; reasonKey: string } | null;
    };

export type ErrorCode =
  | "wrong-phase"
  | "not-allowed"
  | "problem-ended"
  | "step-resolved"
  | "language-unsupported";

export type CommandResult =
  | { ok: true; answer?: AnswerOutcome }
  | { ok: false; code: ErrorCode; command: Command["type"]; phase: Phase };

export interface EventCommon {
  lessonId: string;
  phase: Phase;
  problemId: string | null;
  stepId: string | null;
  stepIndex: number | null;
  hintLevel: number | null;
  budgetRemaining: number | null;
  budget: number | null;
  answerState: AnswerState | null;
}

export type EngineEvent = EventCommon &
  (
    | { type: "answer-correct" }
    | { type: "answer-wrong"; reason: "incorrect-value" | "unit-mismatch" }
    | { type: "misconception-matched"; id: string; nameKey: string; reasonKey: string }
    | { type: "hint-shown"; hintKey: string }
    | {
        type: "step-revealed";
        reason: "budget" | "ladder";
        revealedStepId: string;
        solutionKey: string;
        correctAnswer: CorrectAnswer;
      }
    | { type: "budget-exhausted" }
    | { type: "step-advanced"; previousStepId: string; newStepId: string }
    | {
        type: "problem-ended";
        endReason: "completed" | "budget-exhausted";
        stepsSolved: number;
        stepsRevealed: number;
        wrongTries: number;
      }
    | { type: "phase-changed"; from: Phase; to: Phase }
    | { type: "language-changed"; from: Language; to: Language }
  );

export type ValidationCode =
  | "hint-missing"
  | "hint-key-reused"
  | "budget-invalid"
  | "steps-missing"
  | "assumptions-missing"
  | "problems-missing"
  | "phase-content-empty"
  | "value-not-finite"
  | "unit-empty"
  | "tolerance-invalid"
  | "misconception-overlaps-correct"
  | "id-duplicate"
  | "key-missing";
