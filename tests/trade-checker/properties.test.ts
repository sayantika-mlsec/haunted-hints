import { describe, expect, it } from "vitest";
import { ceilCents, multiplyDecimal, toDecimal } from "../../apps/trade-checker/src/rounding";
import type { Decimal } from "../../apps/trade-checker/src/rounding";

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
});
