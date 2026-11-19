import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";

// The one table that holds the rates a second time. It is copied from the
// design table and compared with the Rate_File entry by entry. The literal
// scan skips this file by name.

const ZERODHA_CHARGES = "https://zerodha.com/charges";
const ZERODHA_ETF_STT = "https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/stt-etfs";
const NSE_TXN_CIRCULAR = "https://nsearchives.nseindia.com/content/circulars/FA73061.pdf";
const NSE_STAMP_DUTY = "https://nseindia.com/invest/first-time-investor-sebi-turnover-fees-stt-other-levies";
const ZERODHA_DP = "https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/what-do-dp-charges-mean";
const SEC_ADVISORY = "https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2";
const FINRA_SCHEDULE = "https://www.finra.org/rules-guidance/rule-filings/sr-finra-2024-019/fee-adjustment-schedule";

type Row = readonly [
  id: string,
  rate: string,
  profile: string,
  side: string,
  value: number,
  status: string,
  sourceUrl: readonly string[] | null,
];

const TABLE: readonly Row[] = [
  ["india-stock-delivery.buy.brokerage", "brokerage", "india-stock-delivery", "buy", 0, "confirmed", [ZERODHA_CHARGES]],
  ["india-stock-delivery.sell.brokerage", "brokerage", "india-stock-delivery", "sell", 0, "confirmed", [ZERODHA_CHARGES]],
  ["india-etf-delivery.buy.brokerage", "brokerage", "india-etf-delivery", "buy", 0, "confirmed", [ZERODHA_CHARGES]],
  ["india-etf-delivery.sell.brokerage", "brokerage", "india-etf-delivery", "sell", 0, "confirmed", [ZERODHA_CHARGES]],
  ["india-stock-delivery.buy.stt", "stt", "india-stock-delivery", "buy", 0.1, "confirmed", [ZERODHA_CHARGES]],
  ["india-stock-delivery.sell.stt", "stt", "india-stock-delivery", "sell", 0.1, "confirmed", [ZERODHA_CHARGES]],
  ["india-etf-delivery.buy.stt", "stt", "india-etf-delivery", "buy", 0, "confirmed", [ZERODHA_ETF_STT]],
  ["india-etf-delivery.sell.stt", "stt", "india-etf-delivery", "sell", 0.001, "confirmed", [ZERODHA_ETF_STT]],
  ["india-stock-delivery.buy.exchange-txn", "exchange-txn", "india-stock-delivery", "buy", 0.00307, "confirmed", [ZERODHA_CHARGES, NSE_TXN_CIRCULAR]],
  ["india-stock-delivery.sell.exchange-txn", "exchange-txn", "india-stock-delivery", "sell", 0.00307, "confirmed", [ZERODHA_CHARGES, NSE_TXN_CIRCULAR]],
  ["india-etf-delivery.buy.exchange-txn", "exchange-txn", "india-etf-delivery", "buy", 0.00307, "confirmed", [ZERODHA_CHARGES, NSE_TXN_CIRCULAR]],
  ["india-etf-delivery.sell.exchange-txn", "exchange-txn", "india-etf-delivery", "sell", 0.00307, "confirmed", [ZERODHA_CHARGES, NSE_TXN_CIRCULAR]],
  ["india-stock-delivery.buy.sebi-fee", "sebi-fee", "india-stock-delivery", "buy", 0.0001, "confirmed", [ZERODHA_CHARGES]],
  ["india-stock-delivery.sell.sebi-fee", "sebi-fee", "india-stock-delivery", "sell", 0.0001, "confirmed", [ZERODHA_CHARGES]],
  ["india-etf-delivery.buy.sebi-fee", "sebi-fee", "india-etf-delivery", "buy", 0.0001, "confirmed", [ZERODHA_CHARGES]],
  ["india-etf-delivery.sell.sebi-fee", "sebi-fee", "india-etf-delivery", "sell", 0.0001, "confirmed", [ZERODHA_CHARGES]],
  ["india-stock-delivery.buy.gst", "gst", "india-stock-delivery", "buy", 18, "confirmed", [ZERODHA_CHARGES]],
  ["india-stock-delivery.sell.gst", "gst", "india-stock-delivery", "sell", 18, "confirmed", [ZERODHA_CHARGES]],
  ["india-etf-delivery.buy.gst", "gst", "india-etf-delivery", "buy", 18, "confirmed", [ZERODHA_CHARGES]],
  ["india-etf-delivery.sell.gst", "gst", "india-etf-delivery", "sell", 18, "confirmed", [ZERODHA_CHARGES]],
  ["india-stock-delivery.buy.stamp-duty", "stamp-duty", "india-stock-delivery", "buy", 0.015, "confirmed", [NSE_STAMP_DUTY]],
  ["india-etf-delivery.buy.stamp-duty", "stamp-duty", "india-etf-delivery", "buy", 0.015, "assumed", [NSE_STAMP_DUTY]],
  ["india-stock-delivery.sell.dp-charge", "dp-charge", "india-stock-delivery", "sell", 15.34, "confirmed", [ZERODHA_DP]],
  ["india-etf-delivery.sell.dp-charge", "dp-charge", "india-etf-delivery", "sell", 15.34, "confirmed", [ZERODHA_DP]],
  ["us-stock-etf.sell.sec-fee", "sec-fee", "us-stock-etf", "sell", 20.6, "confirmed", [SEC_ADVISORY]],
  ["us-stock-etf.sell.sec-fee-min", "sec-fee-min", "us-stock-etf", "sell", 0.01, "assumed", [SEC_ADVISORY]],
  ["us-stock-etf.sell.finra-taf", "finra-taf", "us-stock-etf", "sell", 0.000195, "partly-confirmed", [FINRA_SCHEDULE]],
  ["us-stock-etf.sell.finra-taf-max", "finra-taf-max", "us-stock-etf", "sell", 9.79, "partly-confirmed", [FINRA_SCHEDULE]],
  ["us-stock-etf.sell.finra-taf-min", "finra-taf-min", "us-stock-etf", "sell", 0.01, "partly-confirmed", [FINRA_SCHEDULE]],
  ["us-stock-etf.buy.commission", "commission", "us-stock-etf", "buy", 0, "assumed", null],
  ["us-stock-etf.sell.commission", "commission", "us-stock-etf", "sell", 0, "assumed", null],
];

describe("Rate_File against the design table", () => {
  it("has the same number of rows as entries", () => {
    expect(RATE_ENTRIES.length).toBe(TABLE.length);
  });

  it("matches the table entry by entry, in order", () => {
    TABLE.forEach((row, index) => {
      const [id, rate, profile, side, value, status, sourceUrl] = row;
      const entry = RATE_ENTRIES[index];
      expect(entry, id).toBeDefined();
      if (entry === undefined) return;
      expect(entry.id).toBe(id);
      expect(entry.id).toBe(`${profile}.${side}.${rate}`);
      expect(entry.market).toBe(profile);
      expect(entry.side).toBe(side);
      expect(entry.value, id).toBe(value);
      expect(entry.status, id).toBe(status);
      expect(entry.sourceUrl, id).toEqual(sourceUrl);
    });
  });
});
