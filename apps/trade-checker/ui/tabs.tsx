import type { ReactNode } from "react";

export type TabId = "check" | "learn" | "simulate";

export const TAB_IDS: readonly TabId[] = ["check", "learn", "simulate"];

export const TAB_LABEL_KEYS: Readonly<Record<TabId, string>> = {
  check: "trade.tabs.check",
  learn: "trade.tabs.learn",
  simulate: "trade.tabs.simulate",
};

/** The id of the button of a tab, for aria-labelledby on a panel. */
export function tabButtonId(id: TabId): string {
  return "trade-tab-" + id;
}

export interface TabsProps {
  readonly active: TabId;
  readonly onSelect: (id: TabId) => void;
  readonly t: (key: string) => string;
}

/** A tablist of three native buttons. The active one is a bold, filled pill. Changed in 5.4: valid ARIA for buttons that switch views. */
export function Tabs({ active, onSelect, t }: TabsProps): ReactNode {
  return (
    <div className="trade-tabs" role="tablist" aria-label={t("trade.tabs.label")}>
      {TAB_IDS.map((id) => (
        <button
          key={id}
          id={tabButtonId(id)}
          type="button"
          role="tab"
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
