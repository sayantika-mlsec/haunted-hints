// @vitest-environment jsdom
// Bug B guard, other side: a visible (not hidden) money value still shows its
// currency symbol directly before the number, for each of the three profiles.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { displayNumber, translate } from "skeleton";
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
const showAll = createFormatter(new Set<string>(), t("trade.learn.hidden"));

describe("Visible values keep their currency symbol", () => {
  it.each(PROFILES)("%s: symbol sits directly before the number in every money panel", (profile) => {
    const analysis = analyseTrade(toRaw({ ...initialForm(), profile, touched: true, winRate: "40" }));
    if (analysis.kind !== "ready") throw new Error("position is not ready for " + profile);
    if (analysis.breakEven.status !== "found") throw new Error("no break-even for " + profile);
    if (analysis.edge.status !== "ok") throw new Error("no edge for " + profile);
    const symbol = t(CURRENCY_KEY[analysis.trade.profile]);
    expect(symbol).not.toBe("");

    const { position, breakEven, edge } = analysis;
    const checks: readonly [string, ReactNode, number][] = [
      ["outputs", <OutputsPanel position={position} currencySymbol={symbol} fmt={showAll} t={t} />, position.positionValue],
      [
        "charges",
        <ChargesTable captionKey="trade.output.charges-at-target" side={position.atTarget} currencySymbol={symbol} fmt={showAll} t={t} />,
        position.atTarget.roundTripTotal,
      ],
      [
        "break-even",
        <BreakEvenPanel profile={analysis.trade.profile} breakEven={breakEven} winRate={analysis.breakEvenWinRate} currencySymbol={symbol} fmt={showAll} t={t} />,
        breakEven.price,
      ],
      [
        "edge",
        <EdgePanel winRateText="40" winRateError={null} edge={edge} currencySymbol={symbol} dispatch={() => undefined} disabled fmt={showAll} t={t} />,
        Math.abs(edge.edgeValue),
      ],
    ];
    for (const [name, node, value] of checks) {
      const { container } = render(node);
      expect(container.textContent, name).toContain(symbol + displayNumber(value, 2));
      cleanup();
    }
  });
});
