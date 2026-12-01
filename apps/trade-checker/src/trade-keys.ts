import { PROFILES, type Status, type Unit } from "../fees/types";
import { LEARN_STATIC_KEYS } from "./learn/keys";
import { MINIMAL_KEYS } from "./learn/minimal";
import { RULE_ERROR_CODES, ruleKey } from "./rule-errors";
import { WARNING_IDS } from "./trade-types";

// Key names only. The texts come from the catalogues.

// Each record lists every member of its union, so a new member is a type error here.
const UNIT_RECORD: Record<Unit, null> = {
  "percent-of-value": null,
  "percent-of-charges": null,
  "inr-per-order": null,
  "inr-per-sale": null,
  "usd-per-order": null,
  "usd-per-million-value": null,
  "usd-per-share": null,
  "usd-per-trade": null,
};

const STATUS_RECORD: Record<Status, null> = {
  confirmed: null,
  "partly-confirmed": null,
  assumed: null,
};

export const UNIT_IDS = Object.keys(UNIT_RECORD) as Unit[];
export const RATE_STATUS_IDS = Object.keys(STATUS_RECORD) as Status[];
export const ASSUMPTION_KIND_IDS = ["rate", "rule"] as const;

export const APP_KEYS: readonly string[] = [
  "trade.app.title",
  "trade.app.section.position",
  "trade.app.section.settings",
  "trade.app.section.thresholds",
  "trade.app.section.outputs",
  "trade.app.section.charges",
  "trade.app.section.break-even",
  "trade.app.section.warnings",
  "trade.app.section.edge",
  "trade.app.section.learn",
  "trade.app.section.notes",
  "trade.app.section.assumptions",
  "trade.tabs.label",
  "trade.tabs.check",
  "trade.tabs.learn",
  "trade.tabs.simulate",
  "trade.shell.stage-label",
  "trade.shell.card-label",
  "trade.results.invalid",
  "trade.details.warning-limits",
  "trade.details.assumptions",
  "trade.hint.stop",
  "trade.hint.target",
  "trade.field.market",
  "trade.field.account",
  "trade.field.buy-price",
  "trade.field.stop",
  "trade.field.target",
  "trade.field.shares-override",
  "trade.field.risk-percent",
  "trade.field.win-rate",
];

export const MARKET_KEYS: readonly string[] = PROFILES.map((id) => "trade.market." + id);

export const CURRENCY_KEYS: readonly string[] = ["trade.currency.inr", "trade.currency.usd"];

export const RULE_KEYS: readonly string[] = RULE_ERROR_CODES.map(ruleKey);

export const SHARES_KEYS: readonly string[] = [
  "trade.shares.source-formula",
  "trade.shares.source-override",
  "trade.shares-zero.risk",
  "trade.shares-zero.afford",
];

export const OUTPUT_KEYS: readonly string[] = [
  "trade.output.shares",
  "trade.output.position-value",
  "trade.output.price-risk",
  "trade.output.gross-target-profit",
  "trade.output.net-target-profit",
  "trade.output.net-stop-loss",
  "trade.output.r-multiple",
  "trade.output.cost-at-target",
  "trade.output.cost-at-stop",
  "trade.output.charges-at-target",
  "trade.output.charges-at-stop",
  "trade.rounding.down",
  "trade.rounding.up",
  "trade.rounding.display-only",
  "trade.note.one-r",
  "trade.note.two-exits",
  "trade.note.india-rounding",
];

export const BREAK_EVEN_KEYS: readonly string[] = [
  "trade.break-even.price",
  "trade.break-even.grid-note",
  "trade.break-even.tick-note",
  "trade.break-even.not-found",
  "trade.break-even-win-rate.label",
  "trade.break-even-win-rate.unreachable",
  "trade.break-even-win-rate.assumption",
];

export const WARNING_KEYS: readonly string[] = WARNING_IDS.map((id) => "trade.warning." + id);

export const THRESHOLD_KEYS: readonly string[] = WARNING_IDS.map((id) => "trade.threshold." + id);

export const WARNING_EXTRA_KEYS: readonly string[] = ["trade.warning.which-exit"];

export const VERDICT_KEYS: readonly string[] = [
  "trade.verdict.line",
  "trade.verdict.fired",
  "trade.verdict.passed",
  "trade.verdict.main",
  ...WARNING_IDS.map((id) => "trade.verdict.name." + id),
];

export const EDGE_KEYS: readonly string[] = [
  "trade.edge.win-rate",
  "trade.edge.prompt",
  "trade.edge.value",
  "trade.edge.assumption-identical",
  "trade.edge.assumption-typed",
];

export const ASSUMPTION_LABEL_KEYS: readonly string[] = [
  ...RATE_STATUS_IDS.map((id) => "trade.rate-status." + id),
  ...ASSUMPTION_KIND_IDS.map((id) => "trade.assumption-kind." + id),
  "trade.assumption.no-source",
  "trade.assumption.label.rate",
  "trade.assumption.label.status",
  "trade.assumption.label.source",
  "trade.assumption.label.date",
  "trade.assumption.label.page",
  "trade.assumption.related-page",
  ...UNIT_IDS.map((id) => "trade.unit." + id),
];

export const EXAMPLE_KEYS: readonly string[] = ["trade.example.label", "trade.example.reset"];

export const SLIDER_KEYS: readonly string[] = [
  "trade.slider.stop",
  "trade.slider.target",
  "trade.slider.disabled-reason",
];

/** The one-line note above the tiles of a tab that shows a hidden-answer label. */
export const HIDDEN_NOTE_KEY = "trade.learn.hidden-note";

export const HIDDEN_NOTE_KEYS: readonly string[] = [HIDDEN_NOTE_KEY];

/** The texts of the box that replaces the Completed screen of learning mode. */
export const FINISH_BOX_KEYS: readonly string[] = [
  "trade.learn.finished-title",
  "trade.learn.practise-again",
  "trade.learn.final-answers",
];

export const TRADE_UI_KEYS: readonly string[] = [
  ...APP_KEYS,
  ...MARKET_KEYS,
  ...CURRENCY_KEYS,
  ...RULE_KEYS,
  ...SHARES_KEYS,
  ...OUTPUT_KEYS,
  ...BREAK_EVEN_KEYS,
  ...WARNING_KEYS,
  ...THRESHOLD_KEYS,
  ...WARNING_EXTRA_KEYS,
  ...VERDICT_KEYS,
  ...EDGE_KEYS,
  ...ASSUMPTION_LABEL_KEYS,
  ...EXAMPLE_KEYS,
  ...SLIDER_KEYS,
  ...HIDDEN_NOTE_KEYS,
  ...FINISH_BOX_KEYS,
  ...Object.values(MINIMAL_KEYS),
  ...LEARN_STATIC_KEYS,
];
