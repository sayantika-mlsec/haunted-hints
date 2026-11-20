// India delivery charges for one side of a trade.
//
// Scope: the lines cover brokerage, STT, exchange transaction charge, SEBI
// turnover fee, GST, and stamp duty (buy) or DP charge (sell). Spread,
// slippage, exchange access fees, currency conversion and tax collected at
// source are left out. India lines are not rounded one by one, so a contract
// note can differ by a paisa.
import type { RateEntry, Side } from "../fees/types";
import type { ChargeLine } from "./costs";
import { rateId, rateOf } from "./rate-lookup";
import type { Settings } from "./settings";

// A stored percent rate of 0.1 means 0.1%, so the amount is value × percent ÷ 100.
const PERCENT_DIVISOR = 100;

interface SideRates {
  readonly stt: RateEntry;
  readonly exchange: RateEntry;
  readonly sebi: RateEntry;
  readonly gst: RateEntry;
  readonly stamp: RateEntry | null;
}

type IndiaProfile = "india-stock-delivery" | "india-etf-delivery";

function ratesFor(profile: IndiaProfile, side: Side): SideRates {
  if (profile === "india-stock-delivery") {
    if (side === "buy") {
      return {
        stt: rateOf(rateId("india-stock-delivery", "buy", "stt")),
        exchange: rateOf(rateId("india-stock-delivery", "buy", "exchange-txn")),
        sebi: rateOf(rateId("india-stock-delivery", "buy", "sebi-fee")),
        gst: rateOf(rateId("india-stock-delivery", "buy", "gst")),
        stamp: rateOf(rateId("india-stock-delivery", "buy", "stamp-duty")),
      };
    }
    return {
      stt: rateOf(rateId("india-stock-delivery", "sell", "stt")),
      exchange: rateOf(rateId("india-stock-delivery", "sell", "exchange-txn")),
      sebi: rateOf(rateId("india-stock-delivery", "sell", "sebi-fee")),
      gst: rateOf(rateId("india-stock-delivery", "sell", "gst")),
      stamp: null,
    };
  }
  if (side === "buy") {
    return {
      stt: rateOf(rateId("india-etf-delivery", "buy", "stt")),
      exchange: rateOf(rateId("india-etf-delivery", "buy", "exchange-txn")),
      sebi: rateOf(rateId("india-etf-delivery", "buy", "sebi-fee")),
      gst: rateOf(rateId("india-etf-delivery", "buy", "gst")),
      stamp: rateOf(rateId("india-etf-delivery", "buy", "stamp-duty")),
    };
  }
  return {
    stt: rateOf(rateId("india-etf-delivery", "sell", "stt")),
    exchange: rateOf(rateId("india-etf-delivery", "sell", "exchange-txn")),
    sebi: rateOf(rateId("india-etf-delivery", "sell", "sebi-fee")),
    gst: rateOf(rateId("india-etf-delivery", "sell", "gst")),
    stamp: null,
  };
}

export function indiaLines(
  profile: IndiaProfile,
  side: Side,
  value: number,
  settings: Settings,
): ChargeLine[] {
  const rates = ratesFor(profile, side);

  const brokerage = settings.indiaBrokerage;
  const stt = (value * rates.stt.value) / PERCENT_DIVISOR;
  const exchange = (value * rates.exchange.value) / PERCENT_DIVISOR;
  const sebi = (value * rates.sebi.value) / PERCENT_DIVISOR;
  const gstBasis = brokerage + exchange + sebi;
  const gst = (gstBasis * rates.gst.value) / PERCENT_DIVISOR;

  const lines: ChargeLine[] = [
    { charge: "brokerage", side, amount: brokerage, basis: 1, basisKind: "orders", rateIds: [] },
    { charge: "stt", side, amount: stt, basis: value, basisKind: "value", rateIds: [rates.stt.id] },
    {
      charge: "exchange-txn",
      side,
      amount: exchange,
      basis: value,
      basisKind: "value",
      rateIds: [rates.exchange.id],
    },
    {
      charge: "sebi-fee",
      side,
      amount: sebi,
      basis: value,
      basisKind: "value",
      rateIds: [rates.sebi.id],
    },
    {
      charge: "gst",
      side,
      amount: gst,
      basis: gstBasis,
      basisKind: "charges",
      rateIds: [rates.gst.id],
    },
  ];

  if (rates.stamp !== null) {
    lines.push({
      charge: "stamp-duty",
      side,
      amount: (value * rates.stamp.value) / PERCENT_DIVISOR,
      basis: value,
      basisKind: "value",
      rateIds: [rates.stamp.id],
    });
  } else {
    lines.push({
      charge: "dp-charge",
      side,
      amount: settings.indiaDpCharge,
      basis: 1,
      basisKind: "orders",
      rateIds: [],
    });
  }
  return lines;
}
