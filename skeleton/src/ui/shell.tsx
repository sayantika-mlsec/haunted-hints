import type { ReactNode } from "react";

export interface ShellProps {
  /** Content of the single h1 (the app name). The h1 carries the pumpkin class. */
  title: ReactNode;
  /** Optional line under the app name. When set, the h1 and this line share one brand cell. */
  subtitle?: ReactNode;
  /** Progress strip or tabs. */
  nav?: ReactNode;
  /** Switches at the end of the Header row (language toggle, then an app button). */
  toggles?: ReactNode;
  /** Left column content. */
  stage: ReactNode;
  /** Right column content. */
  card: ReactNode;
  /** Accessible names of the two regions, supplied by the app. */
  stageLabel: string;
  cardLabel: string;
  /** Accessible name of the nav slot, supplied by the app. */
  navLabel?: string;
  /** Draws the house in the Scene_Strip. */
  house?: boolean;
  /** Draws the moon in its own cell between the brand cell and the nav. */
  moon?: boolean;
  /** Full-width row under both columns. Rendered as a div, because the apps pass their own footer elements. */
  footer?: ReactNode;
  /** Full-width region between the two columns and the footer. Left out when absent. */
  below?: ReactNode;
}

// Mounted inside AppRoot, which stays the single root element and sets lang.
export function Shell({ title, subtitle, nav, toggles, stage, card, stageLabel, cardLabel, navLabel, house, moon, footer, below }: ShellProps) {
  return (
    <div className="hh-shell">
      <header className="hh-shell__header">
        {subtitle ? (
          <div className="hh-shell__brand">
            <h1 className="hh-pumpkin hh-shell__title">{title}</h1>
            <p className="hh-shell__subtitle">{subtitle}</p>
          </div>
        ) : (
          <h1 className="hh-pumpkin hh-shell__title">{title}</h1>
        )}
        {moon ? <div className="hh-shell__moon" aria-hidden="true" /> : null}
        {nav ? (
          <nav className="hh-shell__nav" aria-label={navLabel}>
            {nav}
          </nav>
        ) : null}
        {toggles ? <div className="hh-shell__toggles">{toggles}</div> : null}
      </header>
      <main className="hh-shell__body">
        <div className="hh-shell__stage" role="region" aria-label={stageLabel}>
          {stage}
        </div>
        <div className="hh-shell__card" role="region" aria-label={cardLabel}>
          {card}
        </div>
      </main>
      {below ? <div className="hh-shell__below">{below}</div> : null}
      {footer ? <div className="hh-shell__footer">{footer}</div> : null}
      <div className={house ? "hh-scene hh-scene--house" : "hh-scene"} aria-hidden="true" />
      {/* Decorative bats: out of flow, after the strip, each bat its own empty element. */}
      <div className="hh-bats" aria-hidden="true">
        <div className="hh-bat hh-bat--1" />
        <div className="hh-bat hh-bat--2" />
        <div className="hh-bat hh-bat--3" />
        <div className="hh-bat hh-bat--4" />
      </div>
    </div>
  );
}
