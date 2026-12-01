// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { ChargeSummary } from "../../apps/trade-checker/ui/charge-summary";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import type { CostSide } from "../../apps/trade-checker/src/position";
afterEach(cleanup);
const side = { buySideTotal: 1.42, sellSideTotal: 16.64, roundTripTotal: 18.06 } as unknown as CostSide;
describe("ChargeSummary heading (Requirement 192.5)", () => {
  const expected: Record<Language, string> = { en: "Charges (fees and taxes)", bn: "চার্জ (ফি ও কর)" };
  for (const language of ["en", "bn"] as const) {
    it(`is headed by trade.checks.charges-title and named by it (${language})`, () => {
      const t = (key: string): string => translate(STATIC_CATALOGUES, key, language);
      render(<ChargeSummary atTarget={side} atStop={side} currencySymbol="₹" fmt={createFormatter(new Set(), "")} headingId="h" t={t} />);
      const table = document.querySelector("table.trade-charge-summary-table");
      expect(table?.querySelector("caption")?.textContent).toBe(expected[language]);
      expect(table?.querySelector("caption")?.textContent).toBe(t("trade.checks.charges-title"));
      expect(table?.getAttribute("aria-label")).toBeNull();
      expect(document.body.textContent).not.toContain(t("trade.app.section.charges") + "Buy");
    });
  }
});
