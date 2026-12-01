import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { RATE_ENTRIES } from "../fees/rates";
import { RELATED_LINK_RATE_IDS } from "../fees/related-links";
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
  const related = RELATED_LINK_RATE_IDS.includes(entry.id);
  const pageLabel = related ? t("trade.assumption.related-page") : t("trade.assumption.label.page");
  return (
    <dl className="trade-assumption-rate">
      <div className="trade-assumption-line">
        <dt>{t("trade.assumption.label.rate")}</dt>
        <dd>
          <span className="trade-number">{displayNumber(entry.value, decimalPlaces(entry.value))}</span>{" "}
          <span className="trade-assumption-unit">{t("trade.unit." + entry.unit)}</span>
        </dd>
      </div>
      <div className="trade-assumption-line">
        <dt>{t("trade.assumption.label.status")}</dt>
        <dd className="trade-assumption-status">{t("trade.rate-status." + entry.status)}</dd>
      </div>
      <div className="trade-assumption-line">
        <dt>{t("trade.assumption.label.source")}</dt>
        <dd className="trade-assumption-source">{entry.source}</dd>
      </div>
      <div className="trade-assumption-line">
        <dt>{t("trade.assumption.label.date")}</dt>
        <dd className="trade-assumption-date">{entry.verifiedOn}</dd>
      </div>
      <div className="trade-assumption-line trade-assumption-page" data-link-kind={related ? "related" : "source"}>
        <dt>{pageLabel}</dt>
        <dd>
          {urls === null ? (
            <span className="trade-assumption-no-source">{t(NO_SOURCE_KEY)}</span>
          ) : (
            urls.map((url) => (
              <a key={url} className="trade-assumption-link" href={url} target="_blank" rel="noreferrer">
                {url}
              </a>
            ))
          )}
        </dd>
      </div>
    </dl>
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
