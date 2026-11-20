import { ASSUMPTIONS, ASSUMPTION_KEY_PREFIX } from "./assumptions";
import type { ChargeId } from "./costs";
import type { Settings } from "./settings";

// Key names only. The texts are supplied later in the catalogues.

export function chargeKey(charge: ChargeId): string {
  return "trade.charge." + charge;
}

export function settingKey(field: keyof Settings): string {
  return "trade.setting." + field.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
}

export function assumptionKey(id: string): string {
  return ASSUMPTION_KEY_PREFIX + id;
}

export const TOTAL_KEYS = {
  buySide: "trade.total.buy-side",
  sellSide: "trade.total.sell-side",
  roundTrip: "trade.total.round-trip",
};

export const SCOPE_NOTE_KEY = "trade.scope-note";

const CHARGE_KEYS: readonly string[] = [
  chargeKey("brokerage"),
  chargeKey("commission"),
  chargeKey("stt"),
  chargeKey("exchange-txn"),
  chargeKey("sebi-fee"),
  chargeKey("gst"),
  chargeKey("stamp-duty"),
  chargeKey("dp-charge"),
  chargeKey("sec-fee"),
  chargeKey("finra-taf"),
];

const SETTING_KEYS: readonly string[] = [
  settingKey("indiaBrokerage"),
  settingKey("indiaDpCharge"),
  settingKey("usCommission"),
];

export const COST_KEYS: readonly string[] = [
  ...CHARGE_KEYS,
  ...SETTING_KEYS,
  TOTAL_KEYS.buySide,
  TOTAL_KEYS.sellSide,
  TOTAL_KEYS.roundTrip,
  SCOPE_NOTE_KEY,
  ...ASSUMPTIONS.map((item) => item.key),
];
