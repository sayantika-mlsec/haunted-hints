// Whether a tab shows at least one hidden-answer label, so the one-line note can show above its tiles.
import type { ReadyAnalysis } from "../src/learn/run-entries";
import type { Formatter } from "./display";
import { isHiddenAnswer } from "./hidden-answer";
import { MONEY_DECIMALS } from "./money-decimals";
import type { TabId } from "./tabs";

const SHARE_DECIMALS = 0;
const R_DECIMALS = 2;

/**
 * true when a figure of the tab is shown as the hidden-answer label.
 * Check: the Outputs figures and the break-even price (the tile figures come from the same values).
 * Simulate: the win size and the loss size (the Risk per trade row and the two drop tiles follow them).
 * Learn: none, the tab holds no figure.
 */
export function hiddenSpotOnTab(
  tab: TabId,
  analysis: ReadyAnalysis,
  fmt: Formatter,
  stopTooTight: boolean,
  t: (key: string) => string,
): boolean {
  const p = analysis.position;
  const texts: string[] = [];
  if (tab === "check") {
    texts.push(
      fmt(p.shares, SHARE_DECIMALS),
      fmt(p.positionValue, MONEY_DECIMALS),
      fmt(p.priceRisk, MONEY_DECIMALS),
      fmt(p.grossTargetProfit, MONEY_DECIMALS),
      fmt(p.atTarget.roundTripTotal, MONEY_DECIMALS),
      fmt(p.atStop.roundTripTotal, MONEY_DECIMALS),
      fmt(p.netTargetProfit, MONEY_DECIMALS),
      fmt(p.netStopLoss, MONEY_DECIMALS),
    );
    if (!stopTooTight) texts.push(fmt(p.rMultiple, R_DECIMALS));
    if (analysis.breakEven.status === "found") texts.push(fmt(analysis.breakEven.price, MONEY_DECIMALS));
  } else if (tab === "simulate") {
    texts.push(fmt(p.netTargetProfit, MONEY_DECIMALS), fmt(p.netStopLoss, MONEY_DECIMALS));
  }
  return texts.some((text) => isHiddenAnswer(text, t));
}
