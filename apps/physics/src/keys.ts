// Literal message keys used by the App components. Names only; each key is
// written out in full and never built from parts.

export const KEYS = {
  app: {
    title: "physics.app.title",
  },
  result: {
    columnQuantity: "physics.result.column-quantity",
    columnBefore: "physics.result.column-before",
    columnAfter: "physics.result.column-after",
    linePredicted: "physics.result.line-predicted",
    lineObserved: "physics.result.line-observed",
    lineTo: "physics.result.line-to",
    lineMatch: "physics.result.line-match",
    lineNoMatch: "physics.result.line-no-match",
  },
  circuit: {
    name: {
      single: "physics.circuit.name.single",
      series: "physics.circuit.name.series",
      parallel: "physics.circuit.name.parallel",
    },
    bulb: "physics.circuit.bulb",
    ordinal: [
      "physics.circuit.bulb-first",
      "physics.circuit.bulb-second",
      "physics.circuit.bulb-third",
    ],
    bulbName: {
      first: "physics.circuit.bulb-name.first",
      second: "physics.circuit.bulb-name.second",
    },
    state: {
      dark: "physics.circuit.state.dark",
      flicker: "physics.circuit.state.flicker",
      lit: "physics.circuit.state.lit",
    },
    brightness: {
      normal: "physics.circuit.brightness.normal",
      bright: "physics.circuit.brightness.bright",
    },
    ammeter: "physics.circuit.ammeter",
    unknownMarker: "physics.circuit.unknown-marker",
    unknownValue: "physics.circuit.unknown-value",
    batteryIdeal: "physics.circuit.battery-ideal",
  },
  header: {
    name: "physics.header.name",
    topic: "physics.header.topic",
    lessonNumber: {
      l1: "physics.header.lesson-number.l1",
      l2: "physics.header.lesson-number.l2",
    },
    lessonTitle: {
      l1: "physics.header.lesson-title.l1",
      l2: "physics.header.lesson-title.l2",
    },
    progress: "physics.header.progress",
    stepDone: "physics.header.step-done",
    problem: "physics.header.problem",
    problemOf: "physics.header.problem-of",
    lessonSwitchLabel: "physics.header.lesson-switch-label",
  },
  shell: {
    headerLabel: "physics.shell.header-label",
    stageLabel: "physics.shell.stage-label",
    cardLabel: "physics.shell.card-label",
  },
  stage: {
    caption: "physics.stage.caption",
    status: {
      dark: "physics.stage.status.dark",
      revealed: "physics.stage.status.revealed",
      flicker: "physics.stage.status.flicker",
      cause: "physics.stage.status.cause",
      lit: "physics.stage.status.lit",
    },
  },
  hint: {
    helper: "physics.hint.helper",
    label: "physics.hint.label",
    of: "physics.hint.of",
    timing: "physics.hint.timing",
  },
  assumptions: {
    button: "physics.assumptions.button",
    idealBattery: "physics.assumption.ideal-battery",
  },
  completed: {
    startLesson2: "physics.completed.start-lesson-2",
  },
  mute: {
    label: "physics.mute.label",
  },
} as const;
