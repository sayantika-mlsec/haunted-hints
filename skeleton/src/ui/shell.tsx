import type { ReactNode } from "react";

export interface ShellProps {
  /** Content of the single h1 (the app name). The h1 carries the pumpkin class. */
  title: ReactNode;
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
}

// Mounted inside AppRoot, which stays the single root element and sets lang.
export function Shell({ title, nav, toggles, stage, card, stageLabel, cardLabel, navLabel, house }: ShellProps) {
  return (
    <div className="hh-shell">
      <header className="hh-shell__header">
        <h1 className="hh-pumpkin hh-shell__title">{title}</h1>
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
      <div className={house ? "hh-scene hh-scene--house" : "hh-scene"} aria-hidden="true" />
    </div>
  );
}
