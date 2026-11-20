import { describe, expect, it } from "vitest";
import * as index from "../../apps/trade-checker/src/index";
import { ASSUMPTIONS } from "../../apps/trade-checker/src/assumptions";
import type { ChargeId } from "../../apps/trade-checker/src/costs";
import {
  assumptionKey,
  chargeKey,
  COST_KEYS,
  SCOPE_NOTE_KEY,
  settingKey,
  TOTAL_KEYS,
} from "../../apps/trade-checker/src/keys";

// A record keyed by ChargeId fails the type check when a charge id is missing.
const CHARGE_IDS: Record<ChargeId, true> = {
  brokerage: true,
  commission: true,
  stt: true,
  "exchange-txn": true,
  "sebi-fee": true,
  gst: true,
  "stamp-duty": true,
  "dp-charge": true,
  "sec-fee": true,
  "finra-taf": true,
};

describe("cost keys", () => {
  it("holds 27 distinct keys", () => {
    expect(COST_KEYS.length).toBe(27);
    expect(new Set(COST_KEYS).size).toBe(27);
  });

  it("starts every key with trade. and none with the reserved prefixes", () => {
    for (const key of COST_KEYS) {
      expect(key.startsWith("trade.")).toBe(true);
      expect(key.startsWith("engine.")).toBe(false);
      expect(key.startsWith("ui.")).toBe(false);
    }
  });

  it("holds the assumption keys of every assumption id", () => {
    for (const item of ASSUMPTIONS) {
      expect(item.key).toBe(assumptionKey(item.id));
      expect(COST_KEYS).toContain(assumptionKey(item.id));
    }
  });

  it("has a key for every charge id", () => {
    for (const id of Object.keys(CHARGE_IDS) as ChargeId[]) {
      expect(chargeKey(id)).toBe("trade.charge." + id);
      expect(COST_KEYS).toContain(chargeKey(id));
    }
  });

  it("writes the setting keys in kebab-case", () => {
    expect(settingKey("indiaBrokerage")).toBe("trade.setting.india-brokerage");
    expect(settingKey("indiaDpCharge")).toBe("trade.setting.india-dp-charge");
    expect(settingKey("usCommission")).toBe("trade.setting.us-commission");
    expect(COST_KEYS).toContain(settingKey("usCommission"));
  });

  it("holds the scope note key and the three total keys", () => {
    expect(SCOPE_NOTE_KEY).toBe("trade.scope-note");
    expect(COST_KEYS).toContain(SCOPE_NOTE_KEY);
    expect(TOTAL_KEYS.buySide).toBe("trade.total.buy-side");
    expect(TOTAL_KEYS.sellSide).toBe("trade.total.sell-side");
    expect(TOTAL_KEYS.roundTrip).toBe("trade.total.round-trip");
    for (const key of Object.values(TOTAL_KEYS)) {
      expect(COST_KEYS).toContain(key);
    }
  });
});

describe("index exports", () => {
  it("exports the names of the design and not the rounding module", () => {
    const names = [
      "calculateCosts",
      "DEFAULT_SETTINGS",
      "RULE_ASSUMPTION_IDS",
      "ASSUMPTIONS",
      "COST_KEYS",
      "PROFILES",
      "assumptionKey",
      "chargeKey",
      "settingKey",
      "RATE_ENTRIES",
    ];
    for (const name of names) {
      expect(Object.keys(index)).toContain(name);
    }
    expect(Object.keys(index)).not.toContain("secFeeDollars");
    expect(Object.keys(index)).not.toContain("toDecimal");
  });
});
