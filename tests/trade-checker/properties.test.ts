import { describe, expect, it } from "vitest";
import { ceilCents, multiplyDecimal, toDecimal } from "../../apps/trade-checker/src/rounding";
import type { Decimal } from "../../apps/trade-checker/src/rounding";
import { calculateCosts } from "../../apps/trade-checker/src/costs";
import { PROFILES } from "../../apps/trade-checker/fees/types";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { rateId, rateOf } from "../../apps/trade-checker/src/rate-lookup";
import { BAD_NUMBERS, BUY_NUMERATORS, SELL_NUMERATORS, SETTINGS_ROWS, SHARE_COUNTS, gridPrice, gridSettings } from "./helpers/grids";

// Grid operands: an integer numerator divided by a power of ten. The text of
// each operand uses an exponent where the shortest form does ("1e-7", "1e21").
const NUMERATORS: readonly number[] = [0, 1, 2, 3, 5, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 25, 99, 100, 101, 205, 206, 995, 1950];
// The operand is numerator / 10^power; a negative power multiplies instead.
const POWERS: readonly number[] = [21, 7, 5, 3, 2, 1, 0, -1, -3, -21];
const DIVISOR_POWERS: readonly bigint[] = [0n, 6n];
const PRODUCT_NUMERATORS: readonly number[] = [1, 5, 7, 15, 205, 1950];
const PRODUCT_POWERS: readonly number[] = [7, 2, -3];

const TEN = 10n;

interface Operand {
  readonly text: string;
  readonly expected: Decimal;
}

function operand(numerator: number, power: number): Operand {
  const text = `${numerator}e${-power}`;
  const n = BigInt(numerator);
  // Built from the grid itself, not from toDecimal.
  const expected: Decimal = power >= 0 ? { units: n, scale: BigInt(power) } : { units: n * TEN ** BigInt(-power), scale: 0n };
  return { text, expected };
}

// Cross multiplication: a and b hold the same value.
function sameValue(a: Decimal, b: Decimal): boolean {
  return a.units * TEN ** b.scale === b.units * TEN ** a.scale;
}

describe("rounding properties", () => {
  it(
    "Feature: cost-profiles, Property 11: The ceiling to the cent is exact",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      let wholeCents = 0;

      const check = (amount: Decimal, divisorPower: bigint): void => {
        const c = ceilCents(amount, divisorPower);
        const s = amount.scale + divisorPower;
        const exact = amount.units * 100n; // the amount in cents, times 10^s
        // c is at least the exact value and one less is below it.
        expect(c * TEN ** s >= exact).toBe(true);
        expect((c - 1n) * TEN ** s < exact).toBe(true);
        if (exact % TEN ** s === 0n) {
          // Exactly a whole number of cents: not raised.
          expect(c * TEN ** s).toBe(exact);
          wholeCents += 1;
        }
        checked += 1;
      };

      for (const numerator of NUMERATORS) {
        for (const power of POWERS) {
          const op = operand(numerator, power);
          const amount = toDecimal(+op.text);
          expect(sameValue(amount, op.expected)).toBe(true);
          for (const divisorPower of DIVISOR_POWERS) check(amount, divisorPower);
        }
      }

      for (const na of PRODUCT_NUMERATORS) {
        for (const pa of PRODUCT_POWERS) {
          for (const nb of PRODUCT_NUMERATORS) {
            for (const pb of PRODUCT_POWERS) {
              const a = toDecimal(+operand(na, pa).text);
              const b = toDecimal(+operand(nb, pb).text);
              check(multiplyDecimal(a, b), 6n);
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
      expect(wholeCents).toBeGreaterThan(0);
    },
  );

  it(
    "Feature: cost-profiles, Property 12: Decimal conversion keeps the text of the number",
    { timeout: 120_000 },
    () => {
      let checked = 0;

      // units written as digits, with the point placed scale digits from the right.
      const written = (d: Decimal): string => {
        const scale = Number(d.scale);
        const digits = d.units.toString().padStart(scale + 1, "0");
        return scale === 0 ? digits : digits.slice(0, digits.length - scale) + "." + digits.slice(digits.length - scale);
      };

      const check = (x: number): void => {
        expect(+written(toDecimal(x))).toBe(x);
        checked += 1;
      };

      // Small, ordinary and large values from the grid.
      for (const numerator of NUMERATORS) {
        for (const power of POWERS) check(+operand(numerator, power).text);
      }
      // Ordinary decimals with more digits, such as 12.345 and 1999.99.
      for (const numerator of [1999, 12345, 123456789, 4503599627370497]) {
        for (const power of [0, 2, 3, 7, -2]) check(+operand(numerator, power).text);
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
    },
  );
});

describe("cost function properties", () => {
  it(
    "Feature: cost-profiles, Property 1: Totals are never negative",
    { timeout: 120_000 },
    () => {
      let checked = 0;

      for (const profile of PROFILES) {
        for (const row of SETTINGS_ROWS) {
          const settings = gridSettings(row);
          for (const shares of SHARE_COUNTS) {
            for (const buy of BUY_NUMERATORS) {
              for (const sell of SELL_NUMERATORS) {
                const result = calculateCosts(profile, settings, shares, gridPrice(buy), gridPrice(sell));
                expect(result.ok).toBe(true);
                if (result.ok) {
                  expect(result.buySideTotal).toBeGreaterThanOrEqual(0);
                  expect(result.sellSideTotal).toBeGreaterThanOrEqual(0);
                  expect(result.roundTripTotal).toBeGreaterThanOrEqual(0);
                }
                checked += 1;
              }
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(1152);
    },
  );

  it(
    "Feature: cost-profiles, Property 2: Every line amount is a finite non-negative number",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      const knownIds = new Set<string>(RATE_ENTRIES.map((entry) => entry.id));

      for (const profile of PROFILES) {
        for (const row of SETTINGS_ROWS) {
          const settings = gridSettings(row);
          for (const shares of SHARE_COUNTS) {
            for (const buy of BUY_NUMERATORS) {
              for (const sell of SELL_NUMERATORS) {
                const result = calculateCosts(profile, settings, shares, gridPrice(buy), gridPrice(sell));
                expect(result.ok).toBe(true);
                if (result.ok) {
                  for (const line of result.lines) {
                    expect(Number.isFinite(line.amount)).toBe(true);
                    expect(line.amount).toBeGreaterThanOrEqual(0);
                    for (const id of line.rateIds) expect(knownIds.has(id)).toBe(true);
                  }
                }
                checked += 1;
              }
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
    },
  );
});

describe("us fee bound properties", () => {
  it(
    "Feature: cost-profiles, Property 3: US fees stay inside their minimum and maximum",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      let reachedFinraMax = 0;
      let reachedSecMin = 0;
      const finraMin = rateOf(rateId("us-stock-etf", "sell", "finra-taf-min")).value;
      const finraMax = rateOf(rateId("us-stock-etf", "sell", "finra-taf-max")).value;
      const secMin = rateOf(rateId("us-stock-etf", "sell", "sec-fee-min")).value;

      for (const row of SETTINGS_ROWS) {
        const settings = gridSettings(row);
        for (const shares of SHARE_COUNTS) {
          for (const buy of BUY_NUMERATORS) {
            for (const sell of SELL_NUMERATORS) {
              const result = calculateCosts("us-stock-etf", settings, shares, gridPrice(buy), gridPrice(sell));
              expect(result.ok).toBe(true);
              if (result.ok) {
                const buyLines = result.lines.filter((line) => line.side === "buy");
                const sellLines = result.lines.filter((line) => line.side === "sell");
                expect(buyLines.some((line) => line.charge === "sec-fee" || line.charge === "finra-taf")).toBe(false);

                const finra = sellLines.filter((line) => line.charge === "finra-taf");
                const sec = sellLines.filter((line) => line.charge === "sec-fee");
                expect(finra).toHaveLength(1);
                expect(sec).toHaveLength(1);
                const finraAmount = (finra[0] as (typeof finra)[number]).amount;
                const secAmount = (sec[0] as (typeof sec)[number]).amount;
                expect(finraAmount).toBeGreaterThanOrEqual(finraMin);
                expect(finraAmount).toBeLessThanOrEqual(finraMax);
                expect(secAmount).toBeGreaterThanOrEqual(secMin);
                if (finraAmount === finraMax) reachedFinraMax += 1;
                if (secAmount === secMin) reachedSecMin += 1;
              }
              checked += 1;
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
      expect(reachedFinraMax).toBeGreaterThan(0);
      expect(reachedSecMin).toBeGreaterThan(0);
    },
  );
});

describe("total properties", () => {
  it(
    "Feature: cost-profiles, Property 4: Totals equal the sums of their lines",
    { timeout: 120_000 },
    () => {
      let checked = 0;

      for (const profile of PROFILES) {
        for (const row of SETTINGS_ROWS) {
          const settings = gridSettings(row);
          for (const shares of SHARE_COUNTS) {
            for (const buy of BUY_NUMERATORS) {
              for (const sell of SELL_NUMERATORS) {
                const result = calculateCosts(profile, settings, shares, gridPrice(buy), gridPrice(sell));
                expect(result.ok).toBe(true);
                if (result.ok) {
                  let buySum = 0;
                  let sellSum = 0;
                  for (const line of result.lines) {
                    if (line.side === "buy") buySum += line.amount;
                    else sellSum += line.amount;
                  }
                  expect(result.buySideTotal).toBe(buySum);
                  expect(result.sellSideTotal).toBe(sellSum);
                  expect(result.roundTripTotal).toBe(result.buySideTotal + result.sellSideTotal);
                }
                checked += 1;
              }
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
    },
  );
});

describe("sell price properties", () => {
  it(
    "Feature: cost-profiles, Property 5: Changing only the sell price leaves the buy side unchanged",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      const flat = new Set<string>(["brokerage", "commission", "dp-charge"]);

      for (const profile of PROFILES) {
        for (const row of SETTINGS_ROWS) {
          const settings = gridSettings(row);
          for (const shares of SHARE_COUNTS) {
            for (const buy of BUY_NUMERATORS) {
              // Unordered pairs of the sell prices: each pair is taken once.
              for (let i = 0; i < SELL_NUMERATORS.length; i += 1) {
                for (let j = i + 1; j < SELL_NUMERATORS.length; j += 1) {
                  const a = calculateCosts(profile, settings, shares, gridPrice(buy), gridPrice(SELL_NUMERATORS[i] as number));
                  const b = calculateCosts(profile, settings, shares, gridPrice(buy), gridPrice(SELL_NUMERATORS[j] as number));
                  expect(a.ok).toBe(true);
                  expect(b.ok).toBe(true);
                  if (a.ok && b.ok) {
                    expect(a.lines.filter((line) => line.side === "buy")).toEqual(b.lines.filter((line) => line.side === "buy"));
                    expect(a.buySideTotal).toBe(b.buySideTotal);
                    expect(a.lines.filter((line) => flat.has(line.charge))).toEqual(b.lines.filter((line) => flat.has(line.charge)));
                  }
                  checked += 1;
                }
              }
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(1728);
    },
  );
});

describe("bad input properties", () => {
  it(
    "Feature: cost-profiles, Property 6: Bad input gives its code and nothing else is returned",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      const goodShares = 7;
      const goodBuy = gridPrice(9);
      const goodSell = gridPrice(11);
      const targets = [
        { code: "shares-invalid", path: "$.shares" },
        { code: "buy-price-invalid", path: "$.buyPrice" },
        { code: "sell-price-invalid", path: "$.sellPrice" },
      ] as const;

      for (const profile of PROFILES) {
        for (const row of SETTINGS_ROWS) {
          const settings = gridSettings(row);
          for (const bad of BAD_NUMBERS) {
            for (const target of targets) {
              const shares = target.path === "$.shares" ? bad : goodShares;
              const buy = target.path === "$.buyPrice" ? bad : goodBuy;
              const sell = target.path === "$.sellPrice" ? bad : goodSell;
              const result = calculateCosts(profile, settings, shares, buy, sell);
              expect(result.ok).toBe(false);
              if (!result.ok) {
                expect(result.errors).toEqual([{ code: target.code, path: target.path }]);
                expect(Object.keys(result)).toEqual(["ok", "errors"]);
                expect("lines" in result).toBe(false);
                expect("buySideTotal" in result).toBe(false);
                expect("sellSideTotal" in result).toBe(false);
                expect("roundTripTotal" in result).toBe(false);
              }
              checked += 1;
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
    },
  );
});

describe("error order properties", () => {
  it(
    "Feature: cost-profiles, Property 7: All errors come in argument order and repeat exactly",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      interface Error1 {
        readonly code: string;
        readonly path: string;
      }
      // A choice is a value plus the error group that value must produce.
      interface Choice {
        readonly value: unknown;
        readonly group: readonly Error1[];
      }

      const goodSettings = gridSettings(SETTINGS_ROWS[1] as number[]);
      const profiles: readonly Choice[] = [
        { value: "us-stock-etf", group: [] },
        { value: "bogus", group: [{ code: "profile-unknown", path: "$.profile" }] },
        { value: null, group: [{ code: "profile-unknown", path: "$.profile" }] },
      ];
      // A bad settings object lists its bad fields in field order.
      const settingsChoices: readonly Choice[] = [
        { value: goodSettings, group: [] },
        { value: null, group: [{ code: "settings-invalid", path: "$.settings" }] },
        {
          value: { indiaBrokerage: -1, indiaDpCharge: 3, usCommission: 0 / 0 },
          group: [
            { code: "setting-invalid", path: "$.settings.indiaBrokerage" },
            { code: "setting-invalid", path: "$.settings.usCommission" },
          ],
        },
        {
          value: {},
          group: [
            { code: "setting-invalid", path: "$.settings.indiaBrokerage" },
            { code: "setting-invalid", path: "$.settings.indiaDpCharge" },
            { code: "setting-invalid", path: "$.settings.usCommission" },
          ],
        },
      ];
      const sharesChoices: readonly Choice[] = [
        { value: 7, group: [] },
        { value: 0, group: [{ code: "shares-invalid", path: "$.shares" }] },
        { value: 0 / 0, group: [{ code: "shares-invalid", path: "$.shares" }] },
      ];
      // Bad prices are small, so shares times price never overflows.
      const buyChoices: readonly Choice[] = [
        { value: gridPrice(9), group: [] },
        { value: -1, group: [{ code: "buy-price-invalid", path: "$.buyPrice" }] },
        { value: "5", group: [{ code: "buy-price-invalid", path: "$.buyPrice" }] },
      ];
      const sellChoices: readonly Choice[] = [
        { value: gridPrice(11), group: [] },
        { value: 0, group: [{ code: "sell-price-invalid", path: "$.sellPrice" }] },
        { value: undefined, group: [{ code: "sell-price-invalid", path: "$.sellPrice" }] },
      ];

      for (const p of profiles) {
        for (const st of settingsChoices) {
          for (const sh of sharesChoices) {
            for (const b of buyChoices) {
              for (const se of sellChoices) {
                const groups = [p, st, sh, b, se];
                const expected = groups.flatMap((g) => g.group);
                const first = calculateCosts(p.value, st.value, sh.value, b.value, se.value);
                const second = calculateCosts(p.value, st.value, sh.value, b.value, se.value);
                expect(second).toEqual(first);
                if (expected.length === 0) {
                  expect(first.ok).toBe(true);
                } else {
                  expect(first.ok).toBe(false);
                  if (!first.ok) expect(first.errors).toEqual(expected);
                }
                checked += 1;
              }
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(324);
    },
  );
});

describe("purity properties", () => {
  it(
    "Feature: cost-profiles, Property 8: Inputs are not modified and the function is pure",
    { timeout: 120_000 },
    () => {
      let checked = 0;

      for (const profile of PROFILES) {
        for (const row of SETTINGS_ROWS) {
          const settings = gridSettings(row);
          for (const shares of SHARE_COUNTS) {
            for (const buy of BUY_NUMERATORS) {
              for (const sell of SELL_NUMERATORS) {
                const buyPrice = gridPrice(buy);
                const sellPrice = gridPrice(sell);
                // All arguments are plain finite values, so a JSON round trip is a deep clone.
                const before: unknown = JSON.parse(JSON.stringify([profile, settings, shares, buyPrice, sellPrice]));

                const first = calculateCosts(profile, settings, shares, buyPrice, sellPrice);
                expect([profile, settings, shares, buyPrice, sellPrice]).toEqual(before);

                const second = calculateCosts(profile, settings, shares, buyPrice, sellPrice);
                expect([profile, settings, shares, buyPrice, sellPrice]).toEqual(before);
                expect(second).toEqual(first);
                expect(first.ok).toBe(true);
                checked += 1;
              }
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
    },
  );
});

describe("unused setting properties", () => {
  it(
    "Feature: cost-profiles, Property 9: A Setting that does not apply to the Profile changes nothing",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      const indiaProfiles = ["india-stock-delivery", "india-etf-delivery"] as const;
      const unusedUs = ["indiaBrokerage", "indiaDpCharge"] as const;

      for (let r = 0; r < SETTINGS_ROWS.length; r += 1) {
        const settings = gridSettings(SETTINGS_ROWS[r] as number[]);
        // The settings of the next row supply the changed value of each field.
        const other = gridSettings(SETTINGS_ROWS[(r + 1) % SETTINGS_ROWS.length] as number[]);
        for (const shares of SHARE_COUNTS) {
          for (const buy of BUY_NUMERATORS) {
            for (const sell of SELL_NUMERATORS) {
              const buyPrice = gridPrice(buy);
              const sellPrice = gridPrice(sell);

              for (const profile of indiaProfiles) {
                const a = calculateCosts(profile, settings, shares, buyPrice, sellPrice);
                const b = calculateCosts(profile, { ...settings, usCommission: other.usCommission }, shares, buyPrice, sellPrice);
                expect(a.ok).toBe(true);
                expect(b).toEqual(a);
                checked += 1;
              }

              const us = calculateCosts("us-stock-etf", settings, shares, buyPrice, sellPrice);
              expect(us.ok).toBe(true);
              for (const field of unusedUs) {
                const changed = calculateCosts("us-stock-etf", { ...settings, [field]: other[field] }, shares, buyPrice, sellPrice);
                expect(changed).toEqual(us);
                checked += 1;
              }
            }
          }
        }
      }

      // A negative value in a field the Profile does not use is still rejected.
      const unusedByProfile = [
        { profile: "india-stock-delivery", field: "usCommission" },
        { profile: "india-etf-delivery", field: "usCommission" },
        { profile: "us-stock-etf", field: "indiaBrokerage" },
        { profile: "us-stock-etf", field: "indiaDpCharge" },
      ] as const;
      for (const row of SETTINGS_ROWS) {
        const settings = gridSettings(row);
        for (const { profile, field } of unusedByProfile) {
          const result = calculateCosts(profile, { ...settings, [field]: -1 }, 7, gridPrice(9), gridPrice(11));
          expect(result.ok).toBe(false);
          if (!result.ok) expect(result.errors).toEqual([{ code: "setting-invalid", path: `$.settings.${field}` }]);
          checked += 1;
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
    },
  );
});

describe("india brokerage properties", () => {
  it(
    "Feature: cost-profiles, Property 10: A higher brokerage raises the India round trip by at least twice the difference",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      const indiaProfiles = ["india-stock-delivery", "india-etf-delivery"] as const;
      const base = gridSettings(SETTINGS_ROWS[1] as number[]);
      const brokerages = SETTINGS_ROWS.map((row) => gridSettings(row).indiaBrokerage).sort((a, b) => a - b);
      const tolerance = 1e-9;

      // Brokerage is charged on each Side, so the two Sides add twice the
      // difference. GST is added on top of brokerage, so the rise is a little
      // more than that. Example: low 0 and high 2.5 give a rise of at least 5.
      for (const profile of indiaProfiles) {
        for (const shares of SHARE_COUNTS) {
          for (const buy of BUY_NUMERATORS) {
            for (const sell of SELL_NUMERATORS) {
              for (let i = 0; i < brokerages.length; i += 1) {
                for (let j = i + 1; j < brokerages.length; j += 1) {
                  const low = brokerages[i] as number;
                  const high = brokerages[j] as number;
                  if (!(low < high)) continue;
                  const atLow = calculateCosts(profile, { ...base, indiaBrokerage: low }, shares, gridPrice(buy), gridPrice(sell));
                  const atHigh = calculateCosts(profile, { ...base, indiaBrokerage: high }, shares, gridPrice(buy), gridPrice(sell));
                  expect(atLow.ok).toBe(true);
                  expect(atHigh.ok).toBe(true);
                  if (atLow.ok && atHigh.ok) {
                    const floor = 2 * (high - low);
                    expect(atHigh.roundTripTotal - atLow.roundTripTotal).toBeGreaterThanOrEqual(floor * (1 - tolerance));
                  }
                  checked += 1;
                }
              }
            }
          }
        }
      }

      expect(checked).toBeGreaterThan(0);
      expect(checked).toBeLessThanOrEqual(2000);
    },
  );
});