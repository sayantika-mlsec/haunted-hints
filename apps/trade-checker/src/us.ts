// US stock and ETF charges for one side of a trade.
//
// The buy side has the commission line only. The sell side adds the SEC fee
// and the FINRA trading activity fee. The two regulatory fees are rounded in
// the Rounding_Module and nowhere else.
import type { Side } from "../fees/types";
import type { ChargeLine } from "./costs";
import { rateId, rateOf } from "./rate-lookup";
import { finraFeeDollars, secFeeDollars } from "./rounding";
import type { Settings } from "./settings";

export function usLines(
  side: Side,
  shares: number,
  price: number,
  value: number,
  settings: Settings,
): ChargeLine[] {
  const lines: ChargeLine[] = [
    {
      charge: "commission",
      side,
      amount: settings.usCommission,
      basis: 1,
      basisKind: "orders",
      rateIds: [],
    },
  ];
  if (side === "buy") {
    return lines;
  }

  const secRate = rateOf(rateId("us-stock-etf", "sell", "sec-fee"));
  const secMin = rateOf(rateId("us-stock-etf", "sell", "sec-fee-min"));
  const finraRate = rateOf(rateId("us-stock-etf", "sell", "finra-taf"));
  const finraMax = rateOf(rateId("us-stock-etf", "sell", "finra-taf-max"));
  const finraMin = rateOf(rateId("us-stock-etf", "sell", "finra-taf-min"));

  // value is accepted for symmetry with the India lines. The SEC basis is the
  // double product of shares and price, as the design states.
  void value;

  lines.push({
    charge: "sec-fee",
    side,
    amount: secFeeDollars(shares, price, secRate.value, secMin.value),
    basis: shares * price,
    basisKind: "value",
    rateIds: [secRate.id, secMin.id],
  });
  lines.push({
    charge: "finra-taf",
    side,
    amount: finraFeeDollars(shares, finraRate.value, finraMin.value, finraMax.value),
    basis: shares,
    basisKind: "shares",
    rateIds: [finraRate.id, finraMax.id, finraMin.id],
  });
  return lines;
}
