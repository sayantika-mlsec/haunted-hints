import type { ReactNode } from "react";
import type { BreakEvenResult } from "../src/break-even";
import type { BreakEvenWorking } from "../src/break-even-working";
import type { PositionResult } from "../src/position";
import { fillTemplate } from "../src/learn/templates";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { roundingDifference } from "../src/rounding-difference";
import type { Formatter } from "./display";
import { HIDDEN_CLASS, isHiddenAnswer } from "./hidden-answer";
import { Money } from "./tiles";

/** The numbers of the working lines, taken from the existing results. Without it the list shows no working. */
export interface LadderWorking {
  readonly shares: number;
  /** position.grossTargetProfit */
  readonly grossTargetProfit: number;
  /** position.atTarget.roundTripTotal */
  readonly costAtTarget: number;
  /** position.priceRisk */
  readonly priceRisk: number;
  /** position.atStop.roundTripTotal */
  readonly costAtStop: number;
  /** position.atTarget.buySideTotal */
  readonly buyCharges: number;
  /** The figures behind the break-even price, or null when no break-even price was found. */
  readonly breakEven: BreakEvenWorking | null;
}

export interface PriceLadderProps {
  readonly position: PositionResult;
  readonly breakEven: BreakEvenResult;
  readonly buyPrice: number;
  readonly target: number;
  readonly stop: number;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
  /** false leaves out the own title (the Price_Chart title names the list instead). Default true. */
  readonly heading?: boolean;
  /** The id of the element that names the list while heading is false. */
  readonly labelledBy?: string;
  /** Off when absent: the groups show their results and no working. */
  readonly working?: LadderWorking;
}

const DECIMALS = 2;

interface Rung {
  readonly id: "target" | "break-even" | "buy" | "stop";
  readonly price: number;
}

type Translate = (key: string) => string;

/** A line of working. It shows the hidden label alone when any number in it is a hidden answer. */
function WorkingLine({ text, hidden, t }: { readonly text: string; readonly hidden: boolean; readonly t: Translate }): ReactNode {
  return hidden ? (
    <p className={"trade-ladder-working " + HIDDEN_CLASS}>{t(LEARN_HIDDEN_KEY)}</p>
  ) : (
    <p className="trade-ladder-working">{text}</p>
  );
}

/** The rounding note: shown where the shown parts do not add up to the shown result. */
function RoundingNote({ difference, fmt, t }: { readonly difference: number; readonly fmt: Formatter; readonly t: Translate }): ReactNode {
  if (difference === 0) return null;
  return <p className="trade-ladder-note">{fillTemplate(t("trade.ladder.rounding-note"), { amount: fmt(difference, DECIMALS) })}</p>;
}

/**
 * The price list: the prices, then the profit or loss after costs at the target, the loss after costs at the stop
 * and the break-even price. With `working`, each result group has its working. Every number comes from the existing
 * results and goes through fmt. A hidden value shows no currency symbol, and a working line with a hidden number
 * shows the hidden label alone.
 */
export function PriceLadder({
  position,
  breakEven,
  buyPrice,
  target,
  stop,
  currencySymbol,
  fmt,
  t,
  heading = true,
  labelledBy,
  working,
}: PriceLadderProps): ReactNode {
  const rungs: Rung[] = [
    { id: "target", price: target },
    { id: "buy", price: buyPrice },
    { id: "stop", price: stop },
  ];
  if (breakEven.status === "found") {
    rungs.push({ id: "break-even", price: breakEven.price });
  }
  rungs.sort((a, b) => b.price - a.price);
  const money = (value: number): string => fmt(value, DECIMALS);
  // The currency symbol goes first in the working lines; a hidden value stays the label alone.
  const symbolFirst = (value: number): string => {
    const text = money(value);
    return isHiddenAnswer(text, t) ? text : currencySymbol + text;
  };
  const anyHidden = (values: Readonly<Record<string, string>>): boolean => Object.values(values).some((v) => isHiddenAnswer(v, t));

  const resultRung = (id: string, labelKey: string, value: number): ReactNode => (
    <ol className="trade-ladder-list">
      <li className={`trade-ladder-result-rung trade-ladder-${id}`}>
        <span className="trade-ladder-name">{t(labelKey)}</span>{" "}
        <Money text={money(value)} currencySymbol={currencySymbol} t={t} grouped={false} />
      </li>
    </ol>
  );

  let targetWorking: ReactNode = null;
  let stopWorking: ReactNode = null;
  let breakEvenWorking: ReactNode = null;
  if (working !== undefined) {
    const shares = fmt(working.shares, 0);
    // Price profit at the target, then the costs taken off.
    const profit = {
      target: symbolFirst(target),
      buy: symbolFirst(buyPrice),
      shares,
      gross: symbolFirst(working.grossTargetProfit),
      costs: symbolFirst(working.costAtTarget),
      net: symbolFirst(position.netTargetProfit),
    };
    // Price loss at the stop, then the costs added.
    const loss = {
      buy: symbolFirst(buyPrice),
      stop: symbolFirst(stop),
      shares,
      gross: symbolFirst(working.priceRisk),
      costs: symbolFirst(working.costAtStop),
      net: symbolFirst(position.netStopLoss),
    };
    const profitHidden = anyHidden(profit);
    const lossHidden = anyHidden(loss);
    targetWorking = (
      <>
        <WorkingLine text={fillTemplate(t("trade.ladder.working-profit"), profit)} hidden={profitHidden} t={t} />
        {profitHidden ? null : (
          <RoundingNote
            difference={roundingDifference(position.netTargetProfit, [working.grossTargetProfit, -working.costAtTarget], DECIMALS)}
            fmt={fmt}
            t={t}
          />
        )}
      </>
    );
    stopWorking = (
      <>
        <WorkingLine text={fillTemplate(t("trade.ladder.working-loss"), loss)} hidden={lossHidden} t={t} />
        {lossHidden ? null : (
          <RoundingNote
            difference={roundingDifference(position.netStopLoss, [working.priceRisk, working.costAtStop], DECIMALS)}
            fmt={fmt}
            t={t}
          />
        )}
      </>
    );
    if (breakEven.status === "found" && working.breakEven !== null) {
      const be = working.breakEven;
      const buyValue = working.shares * buyPrice;
      const values = {
        shares,
        price: symbolFirst(breakEven.price),
        sale: symbolFirst(be.saleMoney),
        charges: symbolFirst(be.saleCharges),
        left: symbolFirst(be.moneyLeft),
        "buy-value": symbolFirst(buyValue),
        "buy-charges": symbolFirst(working.buyCharges),
        cover: symbolFirst(be.costToCover),
      };
      const hidden = anyHidden(values);
      const line = (key: string, expression: string): string => fillTemplate(t(key), { working: expression });
      breakEvenWorking = (
        <>
          {hidden ? (
            <WorkingLine text="" hidden t={t} />
          ) : (
            <>
              <ol className="trade-ladder-steps">
                <li className="trade-ladder-working">
                  {line("trade.ladder.working-break-even.sale", fillTemplate("{shares} × {price} = {sale}", values))}
                </li>
                <li className="trade-ladder-working">
                  {line("trade.ladder.working-break-even.left", fillTemplate("{sale} − {charges} = {left}", values))}
                </li>
                <li className="trade-ladder-working">
                  {line("trade.ladder.working-break-even.spent", fillTemplate("{buy-value} + {buy-charges} = {cover}", values))}
                </li>
              </ol>
              <WorkingLine text={fillTemplate(t("trade.ladder.working-break-even.closing"), values)} hidden={false} t={t} />
            </>
          )}
          {hidden ? null : (
            <>
              <RoundingNote difference={roundingDifference(be.moneyLeft, [be.saleMoney, -be.saleCharges], DECIMALS)} fmt={fmt} t={t} />
              <RoundingNote difference={roundingDifference(be.costToCover, [buyValue, working.buyCharges], DECIMALS)} fmt={fmt} t={t} />
            </>
          )}
        </>
      );
    }
  }

  return (
    <section className="trade-ladder">
      {heading ? <h2 className="trade-ladder-title">{t("trade.ladder.title")}</h2> : null}
      <div className="trade-ladder-group trade-ladder-group-prices">
        <h3 className="trade-ladder-group-title">{t("trade.ladder.prices-title")}</h3>
        <ol className="trade-ladder-list" aria-labelledby={heading ? undefined : labelledBy}>
          {rungs.map((rung) => (
            <li key={rung.id} className={`trade-ladder-rung trade-ladder-${rung.id}`}>
              <span className="trade-ladder-name">{t(`trade.ladder.${rung.id}`)}</span>{" "}
              <Money text={money(rung.price)} currencySymbol={currencySymbol} t={t} grouped={false} />
            </li>
          ))}
        </ol>
      </div>
      <div className="trade-ladder-group trade-ladder-group-target">
        {resultRung(
          "target-result",
          position.netTargetProfit < 0 ? "trade.ladder.loss-at-target" : "trade.ladder.profit-at-target",
          position.netTargetProfit,
        )}
        {targetWorking}
      </div>
      <div className="trade-ladder-group trade-ladder-group-stop">
        {resultRung("stop-result", "trade.ladder.loss-at-stop", position.netStopLoss)}
        {stopWorking}
      </div>
      {breakEven.status === "not-found" || breakEvenWorking !== null ? (
        <div className="trade-ladder-group trade-ladder-group-break-even">
          <h3 className="trade-ladder-group-title">{t("trade.ladder.break-even-working")}</h3>
          {breakEven.status === "not-found" ? <p className="trade-ladder-working">{t("trade.break-even.not-found")}</p> : breakEvenWorking}
        </div>
      ) : null}
    </section>
  );
}
