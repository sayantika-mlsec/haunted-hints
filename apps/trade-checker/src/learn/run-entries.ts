import { displayNumber } from "skeleton";
import type { Catalogue, CatalogueEntry, Catalogues } from "skeleton";
import type { Analysis } from "../analyse";
import { calculateCosts } from "../costs";
import { CURRENCY_SYMBOL } from "../currency";
import { computeShares } from "../shares";
import { MISC_IDS, STEP_IDS, partKey, runKey, templateKey, type StepId } from "./keys";
import { fillTemplate, placeholders } from "./templates";

export type ReadyAnalysis = Extract<Analysis, { readonly kind: "ready" }>;

const MONEY_DECIMALS = 2;
const SHARE_DECIMALS = 0;
const RATE_DECIMALS = 6;
const PERCENT_SCALE = 100;

/** The placeholder contract: the names each template may use. Key is `<step>.<part>`. */
export const ALLOWED_PLACEHOLDERS: Readonly<Record<string, readonly string[]>> = {
  "shares.hint3": ["account", "risk-percent", "loss-per-share", "buy"],
  "shares.solution": ["risk-shares", "afford-shares", "shares"],
  "shares.misc.forgot-afford-limit.reason": ["risk-shares", "afford-shares"],
  "shares.misc.forgot-risk-limit.reason": ["risk-shares", "afford-shares"],
  "price-risk.hint3": ["shares", "buy", "stop"],
  "price-risk.solution": ["shares", "buy", "stop", "price-risk"],
  "price-risk.misc.one-share-only.reason": ["loss-per-share", "shares"],
  "price-risk.misc.costs-in-1r.reason": ["cost-at-stop"],
  "net-target-profit.hint3": ["shares", "buy", "target", "cost-at-target"],
  "net-target-profit.solution": ["gross", "cost-at-target", "net"],
  "net-target-profit.misc.forgot-costs.reason": ["cost-at-target"],
  "net-target-profit.misc.forgot-sell-side.reason": ["sell-side-cost"],
  "break-even.hint3": ["shares", "buy", "sell-flat-cost", "rate-part", "buy-part"],
  "break-even.solution": ["break-even", "buy", "shares", "sell-flat-cost", "sale-part", "buy-part"],
  "break-even.misc.forgot-sell-side.reason": ["sell-side-cost"],
  "break-even.misc.costed-on-buy-price.reason": ["buy-price-cost"],
};

/** The names whose value is a money amount. Share counts and percentages are not in it. */
const MONEY_NAMES: ReadonlySet<string> = new Set([
  "account",
  "loss-per-share",
  "buy",
  "stop",
  "target",
  "price-risk",
  "cost-at-stop",
  "cost-at-target",
  "gross",
  "net",
  "sell-side-cost",
  "buy-side-cost",
  "sell-flat-cost",
  "break-even",
  "buy-price-cost",
]);
const MINUS_SIGNS: readonly string[] = ["-", "\u2212"];
/** The symbol first, after the minus sign when the text has one. */
function withSymbol(symbol: string, text: string): string {
  const first = text.charAt(0);
  return MINUS_SIGNS.includes(first) ? first + symbol + text.slice(1) : symbol + text;
}
// A number, then one final full stop or danda.
const NUMBER_THEN_MARK = /(\d)[.\u0964]$/;
/** Removes the final "." or danda when the line ends in a number. */
function dropMarkAfterNumber(text: string): string {
  return text.replace(NUMBER_THEN_MARK, "$1");
}
/**
 * Every placeholder value that can be built from the analysis. With a symbol,
 * each money value shows it first. Without one the values are plain numbers.
 */
export function runValues(analysis: ReadyAnalysis, symbol?: string): Readonly<Record<string, string>> {
  const plain = plainRunValues(analysis);
  if (symbol === undefined) return plain;
  const out: Record<string, string> = {};
  for (const [name, text] of Object.entries(plain)) out[name] = MONEY_NAMES.has(name) ? withSymbol(symbol, text) : text;
  return out;
}
function plainRunValues(analysis: ReadyAnalysis): Readonly<Record<string, string>> {
  const { trade, position, breakEven } = analysis;
  const money = (n: number): string => displayNumber(n, MONEY_DECIMALS);
  const values: Record<string, string> = {
    account: money(trade.account),
    "risk-percent": money(trade.riskPercent),
    "loss-per-share": money(trade.buyPrice - trade.stop),
    buy: money(trade.buyPrice),
    stop: money(trade.stop),
    target: money(trade.target),
    shares: displayNumber(position.shares, SHARE_DECIMALS),
    "price-risk": money(position.priceRisk),
    "cost-at-stop": money(position.atStop.roundTripTotal),
    "cost-at-target": money(position.atTarget.roundTripTotal),
    gross: money(position.grossTargetProfit),
    net: money(position.netTargetProfit),
    "sell-side-cost": money(position.atTarget.sellSideTotal),
    "buy-side-cost": money(position.atTarget.buySideTotal),
    "sell-rate": displayNumber(position.sellRate * PERCENT_SCALE, RATE_DECIMALS),
    "sell-flat-cost": money(position.sellFlat),
  };

  const limits = computeShares(trade);
  if (limits.ok) {
    // risk-shares is unavailable only when the risk limit is above MAX_EXACT_WHOLE
    // (riskShares is null), so it cannot be shown as an exact whole number.
    if (limits.riskShares !== null) values["risk-shares"] = displayNumber(limits.riskShares, SHARE_DECIMALS);
    // afford-shares is unavailable only when the account limit is above MAX_EXACT_WHOLE
    // (affordableShares is null).
    if (limits.affordableShares !== null) {
      values["afford-shares"] = displayNumber(limits.affordableShares, SHARE_DECIMALS);
    }
  }

  // break-even is unavailable only when the search found no price up to the limit
  // (status "not-found"). An "error" status never reaches a ready analysis.
  if (breakEven.status === "found") values["break-even"] = money(breakEven.price);

  // buy-price-cost is unavailable only when calculateCosts rejects the same-price
  // round trip (flat.ok is false), which a ready analysis does not normally produce.
  const flat = calculateCosts(trade.profile, trade.settings, position.shares, trade.buyPrice, trade.buyPrice);
  if (flat.ok) values["buy-price-cost"] = money(flat.roundTripTotal);

  return values;
}

/** True when a displayed number has no digit from 1 to 9, so it shows as zero. */
function showsZero(text: string | undefined): boolean {
  return text === undefined || !/[1-9]/.test(text);
}
/**
 * The pieces of the break-even working, in one language. The "(1 - rate%)" factor is left out when
 * the rate shows as zero. The buy-side cost is left out when it shows as zero. A piece that joins
 * onto a phrase starts with one space.
 */
function breakEvenParts(templates: Catalogues, lang: "en" | "bn", values: Readonly<Record<string, string>>): Record<string, string> {
  const piece = (id: string): string => fillTemplate(requireText(templates, lang, partKey(id)), values);
  const rateZero = showsZero(values["sell-rate"]);
  const buyZero = showsZero(values["buy-side-cost"]);
  return {
    "rate-part": rateZero ? "" : " " + piece("hint3-rate"),
    "sale-part": piece(rateZero ? "solution-sale-plain" : "solution-sale-rate"),
    "buy-part": buyZero ? "" : " " + piece("buy-side"),
  };
}
/** The only names whose value may be genuinely unavailable. A part that uses one is skipped. */
const BREAK_EVEN_NAMES: ReadonlySet<string> = new Set(["rate-part", "sale-part", "buy-part"]);
const OPTIONAL_VALUES: ReadonlySet<string> = new Set(["risk-shares", "afford-shares", "break-even", "buy-price-cost"]);

function textOf(entry: CatalogueEntry | undefined): string | null {
  if (entry === undefined) return null;
  return typeof entry === "string" ? entry : entry.text;
}

function partsOf(step: StepId): readonly string[] {
  return ["hint3", "solution", ...MISC_IDS[step].map((id) => `misc.${id}.reason`)];
}

/** The template text of one language, or an Error naming the key when it is missing. */
function requireText(templates: Catalogues, lang: "en" | "bn", key: string): string {
  const text = textOf(templates[lang][key]);
  if (text === null) throw new Error(`missing-template:${lang}:${key}`);
  return text;
}

/** Throws an Error naming the key and the name when the template uses a name outside the contract. */
function requireAllowedNames(text: string, allowed: readonly string[], lang: string, key: string): void {
  for (const name of placeholders(text)) {
    if (!allowed.includes(name)) {
      throw new Error(`name-outside-contract:${lang}:${key}:${name}`);
    }
  }
}

/**
 * The filled run entries under trade.run.<step>.<part>. A missing template, or
 * a name outside the contract, throws an Error that names the key. A part is
 * left out of both languages only when a name it uses has no value, and only
 * for risk-shares, afford-shares, break-even and buy-price-cost.
 * English entries are plain text. Bengali entries need review.
 */
export function buildRunEntries(analysis: ReadyAnalysis, templates: Catalogues): Catalogues {
  const values = runValues(analysis);
  const symbolValues = runValues(analysis, CURRENCY_SYMBOL[analysis.trade.profile]);
  const en: Catalogue = {};
  const bn: Catalogue = {};
  for (const step of STEP_IDS) {
    for (const part of partsOf(step)) {
      const allowed = ALLOWED_PLACEHOLDERS[`${step}.${part}`] ?? [];
      const key = templateKey(step, part);
      const enTemplate = requireText(templates, "en", key);
      const bnTemplate = requireText(templates, "bn", key);
      requireAllowedNames(enTemplate, allowed, "en", key);
      requireAllowedNames(bnTemplate, allowed, "bn", key);

      let unavailable = false;
      for (const name of new Set([...placeholders(enTemplate), ...placeholders(bnTemplate)])) {
        if (values[name] !== undefined || (step === "break-even" && BREAK_EVEN_NAMES.has(name))) continue;
        if (!OPTIONAL_VALUES.has(name)) throw new Error(`no-value:${key}:${name}`);
        unavailable = true;
      }
      if (unavailable) continue;

      // Hint 3, the solution and the mistake explanations show money with the symbol first
      // and end without a mark after a number.
      const enValues = step === "break-even" ? { ...symbolValues, ...breakEvenParts(templates, "en", symbolValues) } : symbolValues;
      const bnValues = step === "break-even" ? { ...symbolValues, ...breakEvenParts(templates, "bn", symbolValues) } : symbolValues;
      const enText = dropMarkAfterNumber(fillTemplate(enTemplate, enValues));
      const bnText = dropMarkAfterNumber(fillTemplate(bnTemplate, bnValues));
      en[runKey(step, part)] = enText;
      bn[runKey(step, part)] = { text: bnText, review: "needs-review" };
    }
  }
  return { en, bn };
}
