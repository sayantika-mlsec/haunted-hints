import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { RATE_ENTRIES } from "../fees/rates";
import { ASSUMPTIONS } from "../src/assumptions";
import type { AssumptionItem } from "../src/assumptions";
import { decimalPlaces } from "../src/rounding";

export interface AssumptionsListProps {
  readonly t: (key: string) => string;
}

const NO_SOURCE_KEY = "trade.assumption.no-source";

function RateDetails({ id, t }: { readonly id: string; readonly t: (key: string) => string }): ReactNode {
  const entry = RATE_ENTRIES.find((candidate) => candidate.id === id);
  if (entry === undefined) return null;
  const urls: readonly string[] | null = entry.sourceUrl;
  return (
    <p className="trade-assumption-rate">
      <span className="trade-number">{displayNumber(entry.value, decimalPlaces(entry.value))}</span>{" "}
      <span className="trade-assumption-unit">{t("trade.unit." + entry.unit)}</span>{" "}
      <span className="trade-assumption-status">{t("trade.rate-status." + entry.status)}</span>{" "}
      <span className="trade-assumption-source">{entry.source}</span>{" "}
      <span className="trade-assumption-date">{entry.verifiedOn}</span>{" "}
      {urls === null ? (
        <span className="trade-assumption-no-source">{t(NO_SOURCE_KEY)}</span>
      ) : (
        urls.map((url) => (
          <a key={url} className="trade-assumption-link" href={url} target="_blank" rel="noreferrer">
            {url}
          </a>
        ))
      )}
    </p>
  );
}

function Item({ item, t }: { readonly item: AssumptionItem; readonly t: (key: string) => string }): ReactNode {
  return (
    <li className="trade-assumption" data-kind={item.kind}>
      <span className="trade-assumption-kind">{t("trade.assumption-kind." + item.kind)}</span>
      <p>{t(item.key)}</p>
      {item.kind === "rate" ? <RateDetails id={item.id} t={t} /> : null}
    </li>
  );
}

/** Every assumption in list order. Rate details are read from the Rate_File at run time. */
export function AssumptionsList({ t }: AssumptionsListProps): ReactNode {
  return (
    <section className="trade-assumptions" aria-labelledby="trade-assumptions-title">
      <h2 id="trade-assumptions-title">{t("trade.app.section.assumptions")}</h2>
      <ul className="trade-assumption-list">
        {ASSUMPTIONS.map((item) => (
          <Item key={item.id} item={item} t={t} />
        ))}
      </ul>
    </section>
  );
}
