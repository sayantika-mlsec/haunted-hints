import type { ReactNode } from "react";

export type TabId = "check" | "learn" | "simulate";

export const TAB_IDS: readonly TabId[] = ["check", "learn", "simulate"];

export const TAB_LABEL_KEYS: Readonly<Record<TabId, string>> = {
  check: "trade.tabs.check",
  learn: "trade.tabs.learn",
  simulate: "trade.tabs.simulate",
};

export interface TabsProps {
  readonly active: TabId;
  readonly onSelect: (id: TabId) => void;
  readonly t: (key: string) => string;
}

/** Three native buttons in a labelled group. The active one is bold and underlined as well as coloured. */
export function Tabs({ active, onSelect, t }: TabsProps): ReactNode {
  return (
    <div className="trade-tabs" role="group" aria-label={t("trade.tabs.label")}>
      {TAB_IDS.map((id) => (
        <button
          key={id}
          type="button"
          className={id === active ? "trade-tab trade-tab-active" : "trade-tab"}
          aria-selected={id === active}
          onClick={() => {
            onSelect(id);
          }}
        >
          {t(TAB_LABEL_KEYS[id])}
        </button>
      ))}
    </div>
  );
}
