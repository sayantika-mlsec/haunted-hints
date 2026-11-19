import type { RateEntry } from "./types";

// The Rate_File. This is the only file in apps/trade-checker where a rate is
// written as a number. Percent values are percent numbers: 0.1 means 0.1%.
// Each entry carries a status that says how far its value is checked: confirmed, partly-confirmed or assumed.

const ZERODHA_CHARGES = "https://zerodha.com/charges";
const ZERODHA_ETF_STT = "https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/stt-etfs";
const NSE_TXN_CIRCULAR = "https://nsearchives.nseindia.com/content/circulars/FA73061.pdf";
const NSE_STAMP_DUTY = "https://nseindia.com/invest/first-time-investor-sebi-turnover-fees-stt-other-levies";
const ZERODHA_DP = "https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/what-do-dp-charges-mean";
const SEC_ADVISORY = "https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2";
const FINRA_SCHEDULE = "https://www.finra.org/rules-guidance/rule-filings/sr-finra-2024-019/fee-adjustment-schedule";

export const RATE_ENTRIES = [
  { id: "india-stock-delivery.buy.brokerage", value: 0, unit: "inr-per-order", market: "india-stock-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.sell.brokerage", value: 0, unit: "inr-per-order", market: "india-stock-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.buy.brokerage", value: 0, unit: "inr-per-order", market: "india-etf-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.sell.brokerage", value: 0, unit: "inr-per-order", market: "india-etf-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.buy.stt", value: 0.1, unit: "percent-of-value", market: "india-stock-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.sell.stt", value: 0.1, unit: "percent-of-value", market: "india-stock-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.buy.stt", value: 0, unit: "percent-of-value", market: "india-etf-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_ETF_STT], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.sell.stt", value: 0.001, unit: "percent-of-value", market: "india-etf-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_ETF_STT], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.buy.exchange-txn", value: 0.00307, unit: "percent-of-value", market: "india-stock-delivery", side: "buy", status: "confirmed", source: "NSE and Zerodha", sourceUrl: [ZERODHA_CHARGES, NSE_TXN_CIRCULAR], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.sell.exchange-txn", value: 0.00307, unit: "percent-of-value", market: "india-stock-delivery", side: "sell", status: "confirmed", source: "NSE and Zerodha", sourceUrl: [ZERODHA_CHARGES, NSE_TXN_CIRCULAR], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.buy.exchange-txn", value: 0.00307, unit: "percent-of-value", market: "india-etf-delivery", side: "buy", status: "confirmed", source: "NSE and Zerodha", sourceUrl: [ZERODHA_CHARGES, NSE_TXN_CIRCULAR], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.sell.exchange-txn", value: 0.00307, unit: "percent-of-value", market: "india-etf-delivery", side: "sell", status: "confirmed", source: "NSE and Zerodha", sourceUrl: [ZERODHA_CHARGES, NSE_TXN_CIRCULAR], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.buy.sebi-fee", value: 0.0001, unit: "percent-of-value", market: "india-stock-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.sell.sebi-fee", value: 0.0001, unit: "percent-of-value", market: "india-stock-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.buy.sebi-fee", value: 0.0001, unit: "percent-of-value", market: "india-etf-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.sell.sebi-fee", value: 0.0001, unit: "percent-of-value", market: "india-etf-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.buy.gst", value: 18, unit: "percent-of-charges", market: "india-stock-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.sell.gst", value: 18, unit: "percent-of-charges", market: "india-stock-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.buy.gst", value: 18, unit: "percent-of-charges", market: "india-etf-delivery", side: "buy", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.sell.gst", value: 18, unit: "percent-of-charges", market: "india-etf-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_CHARGES], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.buy.stamp-duty", value: 0.015, unit: "percent-of-value", market: "india-stock-delivery", side: "buy", status: "confirmed", source: "NSE", sourceUrl: [NSE_STAMP_DUTY], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.buy.stamp-duty", value: 0.015, unit: "percent-of-value", market: "india-etf-delivery", side: "buy", status: "assumed", source: "NSE (equity delivery stamp duty)", sourceUrl: [NSE_STAMP_DUTY], verifiedOn: "2026-11-19" },
  { id: "india-stock-delivery.sell.dp-charge", value: 15.34, unit: "inr-per-sale", market: "india-stock-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_DP], verifiedOn: "2026-11-19" },
  { id: "india-etf-delivery.sell.dp-charge", value: 15.34, unit: "inr-per-sale", market: "india-etf-delivery", side: "sell", status: "confirmed", source: "Zerodha", sourceUrl: [ZERODHA_DP], verifiedOn: "2026-11-19" },
  { id: "us-stock-etf.sell.sec-fee", value: 20.6, unit: "usd-per-million-value", market: "us-stock-etf", side: "sell", status: "confirmed", source: "SEC", sourceUrl: [SEC_ADVISORY], verifiedOn: "2026-11-19" },
  { id: "us-stock-etf.sell.sec-fee-min", value: 0.01, unit: "usd-per-trade", market: "us-stock-etf", side: "sell", status: "assumed", source: "SEC", sourceUrl: [SEC_ADVISORY], verifiedOn: "2026-11-19" },
  { id: "us-stock-etf.sell.finra-taf", value: 0.000195, unit: "usd-per-share", market: "us-stock-etf", side: "sell", status: "partly-confirmed", source: "FINRA", sourceUrl: [FINRA_SCHEDULE], verifiedOn: "2026-11-19" },
  { id: "us-stock-etf.sell.finra-taf-max", value: 9.79, unit: "usd-per-trade", market: "us-stock-etf", side: "sell", status: "partly-confirmed", source: "FINRA", sourceUrl: [FINRA_SCHEDULE], verifiedOn: "2026-11-19" },
  { id: "us-stock-etf.sell.finra-taf-min", value: 0.01, unit: "usd-per-trade", market: "us-stock-etf", side: "sell", status: "partly-confirmed", source: "FINRA", sourceUrl: [FINRA_SCHEDULE], verifiedOn: "2026-11-19" },
  { id: "us-stock-etf.buy.commission", value: 0, unit: "usd-per-order", market: "us-stock-etf", side: "buy", status: "assumed", source: "Generic commission-free broker model", sourceUrl: null, verifiedOn: "2026-11-19" },
  { id: "us-stock-etf.sell.commission", value: 0, unit: "usd-per-order", market: "us-stock-etf", side: "sell", status: "assumed", source: "Generic commission-free broker model", sourceUrl: null, verifiedOn: "2026-11-19" },
] as const satisfies readonly RateEntry[];
