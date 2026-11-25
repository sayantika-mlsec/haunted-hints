// @vitest-environment jsdom
// While the break-even win rate is hidden in learning mode, the placeholder
// must not be followed by a percent sign.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { PROFILES } from "../../apps/trade-checker/fees/types";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { BreakEvenPanel } from "../../apps/trade-checker/ui/break-even-panel";
afterEach(() => {
  cleanup();
});
const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const HIDDEN = t("trade.learn.hidden");
const hideAll = createFormatter({ has: () => true } as unknown as ReadonlySet<string>, HIDDEN);
const showAll = createFormatter({ has: () => false } as unknown as ReadonlySet<string>, HIDDEN);

describe("Hidden break-even win rate carries no percent sign", () => {
  for (const profile of PROFILES) {
    it(profile, () => {
      const analysis = analyseTrade(toRaw({ ...initialForm(), profile, touched: true, winRate: "40" }));
      if (analysis.kind !== "ready") throw new Error("position is not ready for " + profile);
      expect(analysis.breakEvenWinRate.status).toBe("ok");
      const symbol = t(CURRENCY_KEY[analysis.trade.profile]);
      const props = {
        profile: analysis.trade.profile,
        breakEven: analysis.breakEven,
        winRate: analysis.breakEvenWinRate,
        currencySymbol: symbol,
        t,
      };
      const hidden = render(<BreakEvenPanel {...props} fmt={hideAll} />).container;
      const rate = hidden.querySelector(".trade-break-even-win-rate");
      expect(rate?.textContent).toContain(HIDDEN);
      expect(rate?.textContent).not.toContain(HIDDEN + "%");
      expect(rate?.textContent).not.toContain("%");
      cleanup();
      // Visible case keeps the percent sign.
      const shown = render(<BreakEvenPanel {...props} fmt={showAll} />).container;
      expect(shown.querySelector(".trade-break-even-win-rate")?.textContent).toContain("%");
    });
  }
});
