// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { PriceChart } from "../../apps/trade-checker/ui/price-chart";
import { layoutChart, placeBreakEven } from "../../apps/trade-checker/ui/price-chart-layout";
import type { PositionResult } from "../../apps/trade-checker/src/position";

// Labels above their line (target, break-even) start 11 below the label top. Labels below it (buy, stop) keep 14.
// Hand-worked: a label block is 34 high for two lines. The target line is at y 36 and its label top is 36 - 34 = 2,
// so the first baseline is 2 + 11 = 13 (it was 2 + 14 = 16). The second line is 16 lower, at 29, which clears the line at 36.
afterEach(() => {
  cleanup();
});
const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const position = { netTargetProfit: 223.98, netStopLoss: 97.46, rMultiple: 2.79 } as unknown as PositionResult;

describe("PriceChart label baselines", () => {
  it("uses 11 for target and break-even and 14 for buy and stop", () => {
    render(
      <PriceChart
        position={position}
        breakEven={{ status: "found", price: 268.76, cents: 26876n }}
        buyPrice={268.15}
        target={276.76}
        stop={265.28}
        currencySymbol="₹"
        fmt={createFormatter(new Set(), "")}
        t={t}
      />,
    );
    const layout = layoutChart({
      target: 276.76,
      stop: 265.28,
      buy: 268.15,
      // The drawn break-even is 10 units above buy (the real 268.76 is 8.82 units above): 268.15 + 10 / 166 * 11.48.
      breakEven: placeBreakEven(268.15, 268.76, 276.76, 265.28).price,
      hasBreakEven: true,
      lines: { target: 2, breakEven: 1, buy: 1, stop: 2 },
    });
    expect(layout).not.toBeNull();
    const offsets: Record<string, number> = { target: 11, breakEven: 11, buy: 14, stop: 14 };
    const classes: Record<string, string> = {
      target: "target",
      breakEven: "breakeven",
      buy: "buy",
      stop: "stop",
    };
    for (const level of layout!.levels) {
      const y = document.querySelector(`.trade-chart-label-${classes[level.kind]}`)?.getAttribute("y");
      expect(Number(y), level.kind).toBeCloseTo(level.labelTop + offsets[level.kind]!, 9);
    }
  });
});