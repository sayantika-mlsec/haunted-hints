import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { breakEvenWinRate } from "../../apps/trade-checker/src/break-even";
import { computeEdge } from "../../apps/trade-checker/src/edge";
import { makeRng } from "./helpers/rng";

// Fixture net amounts.
const NET_TARGET_PROFIT = 9767.14474;
const NET_STOP_LOSS = 5217.29417;

describe("break-even win rate, the Fixture", () => {
  it("is net stop loss over the sum, 34.82 percent", () => {
    // 5217.29417 / (9767.14474 + 5217.29417) = 5217.29417 / 14984.43891 = 0.348181
    const r = breakEvenWinRate(NET_TARGET_PROFIT, NET_STOP_LOSS);
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(displayNumber(r.value * 100, 2)).toBe("34.82");
  });
});

describe("computeEdge", () => {
  it("gives 776.48 at a 40 percent win rate", () => {
    // 0.4 x 9767.14474 - 0.6 x 5217.29417 = 3906.857896 - 3130.376502 = 776.481394
    const e = computeEdge(40, NET_TARGET_PROFIT, NET_STOP_LOSS);
    expect(e.status).toBe("ok");
    if (e.status !== "ok") return;
    expect(displayNumber(e.edgeValue, 2)).toBe("776.48");
    expect(displayNumber(e.winRate, 1)).toBe("0.4");
  });

  it("gives empty when the win rate is empty", () => {
    expect(computeEdge(null, NET_TARGET_PROFIT, NET_STOP_LOSS)).toEqual({ status: "empty" });
  });
});

describe("breakEvenWinRate, unreachable", () => {
  it("is unreachable when net target profit is zero or below", () => {
    expect(breakEvenWinRate(0, NET_STOP_LOSS)).toEqual({ status: "unreachable" });
    expect(breakEvenWinRate(-NET_TARGET_PROFIT, NET_STOP_LOSS)).toEqual({ status: "unreachable" });
  });
});

describe("Property 8", () => {
  it(
    "Feature: trade-checker-app, Property 8: The break-even win rate zeroes the edge",
    { timeout: 120_000 },
    // Validates: Requirements 5.5, 5.6, 8.3, 8.4
    () => {
      const rng = makeRng(808);
      let ran = 0;
      for (let i = 0; i < 2000; i += 1) {
        const target = 1 + rng.next() * 50000;
        const stop = rng.next() * 50000;
        const be = breakEvenWinRate(target, stop);
        expect(be.status).toBe("ok");
        if (be.status !== "ok") continue;
        const e = computeEdge(be.value * 100, target, stop);
        expect(e.status).toBe("ok");
        if (e.status !== "ok") continue;
        expect(Math.abs(e.edgeValue)).toBeLessThanOrEqual(1e-9 * (target + stop));

        const lo = rng.next() * 100;
        const hi = lo + 1 + rng.next() * 50;
        const eLo = computeEdge(lo, target, stop);
        const eHi = computeEdge(hi, target, stop);
        if (eLo.status === "ok" && eHi.status === "ok") {
          expect(eHi.edgeValue).toBeGreaterThan(eLo.edgeValue);
        }
        ran += 1;
      }
      expect(ran).toBeGreaterThan(0);
    },
  );
});
