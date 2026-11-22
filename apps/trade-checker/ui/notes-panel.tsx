import type { ReactNode } from "react";
import type { Profile } from "../fees/types";
import { SCOPE_NOTE_KEY } from "../src/keys";

export interface NotesPanelProps {
  readonly profile: Profile;
  readonly t: (key: string) => string;
}

const INDIA_PROFILES: readonly Profile[] = ["india-stock-delivery", "india-etf-delivery"];

/** The scope note, the 1R definition, the two-exits statement, and the rounding statements. */
export function NotesPanel({ profile, t }: NotesPanelProps): ReactNode {
  const keys = [
    SCOPE_NOTE_KEY,
    "trade.note.one-r",
    "trade.note.two-exits",
    "trade.rounding.down",
    "trade.rounding.up",
    "trade.rounding.display-only",
    ...(INDIA_PROFILES.includes(profile) ? ["trade.note.india-rounding"] : []),
  ];
  return (
    <section className="trade-notes" aria-labelledby="trade-notes-title">
      <h2 id="trade-notes-title">{t("trade.app.section.notes")}</h2>
      {keys.map((key) => (
        <p key={key}>{t(key)}</p>
      ))}
    </section>
  );
}
