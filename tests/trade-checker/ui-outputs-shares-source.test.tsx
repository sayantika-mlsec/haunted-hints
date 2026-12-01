// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { OutputsPanel } from "../../apps/trade-checker/ui/outputs-panel";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import type { PositionResult } from "../../apps/trade-checker/src/position";
// Requirement 199: the line under the outputs shows only when the share count comes from the formula.
// Hand-worked: risk 5000, 50 a share, so the formula gives 5000 / 50 = 100 shares ("formula"). A share count typed in
// by the user is "override": no line, and no empty paragraph in its place. Only the sharesSource field is read for
// the line, so a position with the other figures set to 0 is enough.
afterEach(cleanup);
const fmt = createFormatter(new Set(), "");
function position(sharesSource: "formula" | "override"): PositionResult {
  const costs = { roundTripTotal: 0, buySideTotal: 0, sellSideTotal: 0 };
  return {
    shares: 100,
    sharesSource,
    positionValue: 0,
    priceRisk: 0,
    grossTargetProfit: 0,
    atTarget: costs,
    atStop: costs,
    netTargetProfit: 0,
    netStopLoss: 0,
    rMultiple: 0,
  } as unknown as PositionResult;
}
function show(sharesSource: "formula" | "override", language: Language): HTMLElement {
  const t = (key: string): string => translate(STATIC_CATALOGUES, key, language);
  const { container } = render(<OutputsPanel position={position(sharesSource)} currencySymbol="₹" fmt={fmt} t={t} />);
  return container;
}
describe("outputs shares source line (Requirement 199)", () => {
  for (const language of ["en", "bn"] as const) {
    it(`shows the formula line for a calculated share count (${language})`, () => {
      const container = show("formula", language);
      const line = container.querySelector(".trade-shares-source");
      expect(line?.textContent).toBe(translate(STATIC_CATALOGUES, "trade.shares.source-formula", language));
    });
    it(`shows no line and no empty element for an entered share count (${language})`, () => {
      const container = show("override", language);
      expect(container.querySelector(".trade-shares-source")).toBeNull();
      expect(container.textContent).not.toContain(translate(STATIC_CATALOGUES, "trade.shares.source-override", language));
      expect(container.querySelector("p")).toBeNull();
    });
  }
  it("does not show Entered by you. for an entered share count", () => {
    expect(show("override", "en").textContent).not.toContain("Entered by you");
  });
});
