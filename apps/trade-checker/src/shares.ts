import {
  MAX_EXACT_WHOLE,
  compareDecimal,
  floorDivide,
  multiplyDecimal,
  subtractDecimal,
  toDecimal,
  wholeToNumber,
} from "./rounding";
import type { Decimal } from "./rounding";
import type { RuleError } from "./rule-errors";
import type { CheckedTrade } from "./trade-types";

export type SharesResult =
  | {
      readonly ok: true;
      readonly shares: number;
      readonly source: "formula" | "override";
      readonly riskShares: number | null;
      readonly affordableShares: number | null;
    }
  | { readonly ok: false; readonly errors: RuleError[] };

export interface ZeroSharesView {
  readonly causes: ("risk" | "afford")[];
  readonly riskAmount: number;
  readonly lossPerShare: number;
}

const PERCENT_BASE = 100;

type Limits = Pick<CheckedTrade, "account" | "buyPrice" | "stop" | "riskPercent">;

/** Both whole-share limits, exact, in BigInt. */
function limits(trade: Limits): { risk: bigint; afford: bigint } {
  const riskAmount = multiplyDecimal(toDecimal(trade.account), toDecimal(trade.riskPercent));
  const lossPerShare = subtractDecimal(toDecimal(trade.buyPrice), toDecimal(trade.stop));
  const risk = floorDivide(riskAmount, multiplyDecimal(toDecimal(PERCENT_BASE), lossPerShare));
  const afford = floorDivide(toDecimal(trade.account), toDecimal(trade.buyPrice));
  return { risk, afford };
}

/** A limit as a double, or null when it does not fit exactly. */
function fitOrNull(n: bigint): number | null {
  return n > MAX_EXACT_WHOLE ? null : wholeToNumber(n);
}

export function computeShares(trade: CheckedTrade): SharesResult {
  const { risk, afford } = limits(trade);
  const riskShares = fitOrNull(risk);
  const affordableShares = fitOrNull(afford);

  if (trade.sharesOverride !== null) {
    const limit: Decimal = { units: MAX_EXACT_WHOLE, scale: 0n };
    if (compareDecimal(toDecimal(trade.sharesOverride), limit) > 0) {
      return { ok: false, errors: [{ code: "value-too-large", path: "$.sharesOverride" }] };
    }
    return { ok: true, shares: trade.sharesOverride, source: "override", riskShares, affordableShares };
  }

  const chosen = risk < afford ? risk : afford;
  if (chosen > MAX_EXACT_WHOLE) {
    return { ok: false, errors: [{ code: "value-too-large", path: "$.account" }] };
  }
  return { ok: true, shares: wholeToNumber(chosen), source: "formula", riskShares, affordableShares };
}

/** Why the formula gives zero shares: the risk limit, the account limit, or both. */
export function zeroSharesView(trade: CheckedTrade): ZeroSharesView {
  const { risk, afford } = limits(trade);
  const causes: ("risk" | "afford")[] = [];
  if (risk === 0n) causes.push("risk");
  if (afford === 0n) causes.push("afford");
  return {
    causes,
    riskAmount: (trade.account * trade.riskPercent) / PERCENT_BASE,
    lossPerShare: trade.buyPrice - trade.stop,
  };
}
