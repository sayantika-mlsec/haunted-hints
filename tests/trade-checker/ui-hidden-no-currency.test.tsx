// @vitest-environment jsdom
// Bug B reproduction: while a learning answer is hidden, the placeholder text
// (key trade.learn.hidden, produced by createFormatter in ui/display.ts) must
// not be preceded by a currency symbol. Checked for every panel that writes a
// money value: outputs, charges table, break-even and edge.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { translate } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { PROFILES } from "../../apps/trade-checker/fees/types";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { BreakEvenPanel } from "../../apps/trade-checker/ui/break-even-panel";
import { ChargesTable } from "../../apps/trade-checker/ui/charges-table";
import { EdgePanel } from "../../apps/trade-checker/ui/edge-panel";
import { OutputsPanel } from "../../apps/trade-checker/ui/outputs-panel";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const HIDDEN = t("trade.learn.hidden");

// Every number is in the hidden set, so the formatter returns the placeholder
// for each value. This is the state of a learning problem before any answer.
const hideAll = createFormatter(
  {
    has: () => true,
  } as unknown as ReadonlySet<string>,
  HIDDEN,
);

function ready(profile: string): Extract<ReturnType<typeof analyseTrade>, { kind: "ready" }> {
  const analysis = analyseTrade(toRaw({ ...initialForm(), profile, touched: true, winRate: "40" }));
  if (analysis.kind !== "ready") throw new Error("position is not ready for " + profile);
  return analysis;
}

/** Every placeholder occurrence in the text, with the character just before it. */
function charsBeforePlaceholder(text: string): string[] {
  const found: string[] = [];
  let at = text.indexOf(HIDDEN);
  while (at !== -1) {
    found.push(at === 0 ? "" : text[at - 1]);
    at = text.indexOf(HIDDEN, at + HIDDEN.length);
  }
  return found;
}

function check(symbol: string, node: ReactNode): void {
  const { container } = render(node);
  const text = container.textContent;
  const before = charsBeforePlaceholder(text);
  expect(before.length).toBeGreaterThan(0);
  expect(text).not.toContain(symbol + HIDDEN);
  expect(before).not.toContain(symbol);
}

describe("Hidden answers carry no currency symbol", () => {
  for (const profile of PROFILES) {
    describe(profile, () => {
      const analysis = ready(profile);
      const symbol = t(CURRENCY_KEY[analysis.trade.profile]);

      it("outputs panel", () => {
        check(symbol, <OutputsPanel position={analysis.position} currencySymbol={symbol} fmt={hideAll} t={t} />);
      });

      it("charges table", () => {
        check(
          symbol,
          <ChargesTable
            captionKey="trade.output.charges-at-target"
            side={analysis.position.atTarget}
            currencySymbol={symbol}
            fmt={hideAll}
            t={t}
          />,
        );
      });

      it("break-even panel", () => {
        check(
          symbol,
          <BreakEvenPanel
            profile={analysis.trade.profile}
            breakEven={analysis.breakEven}
            winRate={analysis.breakEvenWinRate}
            currencySymbol={symbol}
            fmt={hideAll}
            t={t}
          />,
        );
      });

      it("edge panel", () => {
        expect(analysis.edge.status).toBe("ok");
        check(
          symbol,
          <EdgePanel
            winRateText="40"
            winRateError={null}
            edge={analysis.edge}
            currencySymbol={symbol}
            dispatch={() => undefined}
            disabled
            fmt={hideAll}
            t={t}
          />,
        );
      });
    });
  }
});
