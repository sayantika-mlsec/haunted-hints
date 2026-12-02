// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { StoneArea } from "../../apps/trade-checker/ui/stone-area";
import { VerdictCard, splitHeadline } from "../../apps/trade-checker/ui/verdict-card";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { WARNING_IDS, type WarningId } from "../../apps/trade-checker/src/trade-types";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";

// Requirement 141: the Stone_Area, read from the markup.
afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const fmt = (n: number): string => n.toFixed(2);

const VALUES: Record<WarningId, { observed: number; threshold: number }> = {
  "risk-of-account": { observed: 2.4, threshold: 2 },
  "cost-of-target-profit": { observed: 37.62, threshold: 20 },
  "reward-multiple": { observed: 0.62, threshold: 2 },
  "size-of-account": { observed: 60, threshold: 50 },
  "cost-of-risk": { observed: 37.42, threshold: 25 },
};

/** Every warning in WARNING_IDS order, fired when its id is in `fired`. */
function make(fired: readonly WarningId[]): WarningResult[] {
  return WARNING_IDS.map((id) => ({ id, fired: fired.includes(id), ...VALUES[id] }));
}

function renderBoth(warnings: WarningResult[]): void {
  render(
    <>
      <VerdictCard warnings={warnings} fmt={fmt} t={t} />
      <StoneArea warnings={warnings} fmt={fmt} t={t} />
    </>,
  );
}

const explanation = (id: WarningId): string =>
  fillTemplate(t("trade.warning." + id), {
    observed: fmt(VALUES[id].observed),
    threshold: VALUES[id].threshold.toFixed(2),
  });

// Before: the card headline was the full sentence. After: its two lines without the final full stops.
const cardHeadline = (id: WarningId): string => {
  const { first, rest } = splitHeadline(explanation(id));
  return rest === null ? first : first + " " + rest;
};
const stoneElements = (): Element[] =>
  Array.from(document.querySelectorAll(".trade-verdict-card.trade-tombstone, ul.trade-tombstones > li"));
const stoneText = (el: Element): string => {
  if (el.tagName === "LI") return el.textContent ?? "";
  const [, headline, body] = Array.from(el.lastElementChild?.children ?? []);
  return (headline?.textContent ?? "") + " " + (body?.textContent ?? "");
};

describe("Stone_Area (Requirement 141)", () => {
  it("shows each fired warning once, in WARNING_IDS order, for 1 to 4 fired warnings after the card", () => {
    // Fired sets of 2, 3, 4 and 5 warnings: the card takes the first, the stones take the other 1, 2, 3 and 4.
    const sets: WarningId[][] = [
      ["reward-multiple", "size-of-account"],
      ["risk-of-account", "reward-multiple", "cost-of-risk"],
      ["risk-of-account", "cost-of-target-profit", "reward-multiple", "size-of-account"],
      [...WARNING_IDS],
    ];
    for (const fired of sets) {
      renderBoth(make(fired));
      const ordered = WARNING_IDS.filter((id) => fired.includes(id));
      expect(stoneElements().map(stoneText)).toEqual(
        ordered.map((id, i) => (i === 0 ? cardHeadline(id) + " " + t("trade.verdict.main") + " " + t("trade.verdict.name." + id) : explanation(id) + " " + t("trade.verdict.name." + id))),
      );
      // The stone count equals the fired count minus the card.
      expect(document.querySelectorAll("ul.trade-tombstones > li.trade-tombstone")).toHaveLength(fired.length - 1);
      expect(stoneElements()).toHaveLength(fired.length);
      expect(document.querySelectorAll("section.trade-stone-area")).toHaveLength(1);
      const heading = document.querySelector("section.trade-stone-area > h2");
      expect(heading?.textContent).toBe(t("trade.app.section.warnings"));
      cleanup();
    }
  });

  it("shows no section, no heading and no stone for one fired warning or none, and keeps the which-exit statement", () => {
    for (const fired of [[], ["cost-of-risk"]] as WarningId[][]) {
      renderBoth(make(fired));
      expect(document.querySelector(".trade-stone-area")).toBeNull();
      expect(document.querySelector("ul.trade-tombstones")).toBeNull();
      expect(document.querySelector("h2")).toBeNull();
      expect(document.querySelectorAll(".trade-warning-exits")).toHaveLength(1);
      expect(document.querySelector(".trade-warning-exits")?.textContent).toBe(t("trade.warning.which-exit"));
      // No empty box: the only thing the area leaves is that one statement line.
      expect(document.querySelectorAll(".trade-warnings")).toHaveLength(1);
      expect(document.querySelector(".trade-warnings")?.children).toHaveLength(1);
      cleanup();
    }
  });

  it("builds each stone as: art mark, RIP, explanation text, then the name with its shape mark", () => {
    renderBoth(make(["risk-of-account", "reward-multiple"]));
    const stone = document.querySelector("ul.trade-tombstones > li") as HTMLElement;
    const [mark, rip, name] = Array.from(stone.children);
    expect(stone.children).toHaveLength(3);
    expect(mark?.className).toBe("trade-tombstone-mark");
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
    expect(mark?.childNodes).toHaveLength(0);
    expect(rip?.className).toBe("trade-stone-rip");
    expect(rip?.getAttribute("aria-hidden")).toBe("true");
    expect(rip?.childNodes).toHaveLength(0);
    expect(name?.className).toBe("trade-tombstone-name");
    expect(name?.firstElementChild?.className).toBe("trade-shape trade-shape-reward-multiple");
    expect(name?.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    // Text order: the explanation text node sits between the RIP and the name.
    const nodes = Array.from(stone.childNodes);
    expect(nodes.indexOf(rip as ChildNode)).toBeLessThan(nodes.findIndex((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").includes(explanation("reward-multiple"))));
    expect(nodes.findIndex((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").includes("0.62"))).toBeLessThan(
      nodes.indexOf(name as ChildNode),
    );
    // Contains no dagger and no text element.
    expect(stone.textContent).not.toContain("\u2020");
    expect(stone.querySelector("text")).toBeNull();
  });

  it("labels the section with the heading", () => {
    renderBoth(make(["risk-of-account", "reward-multiple"]));
    const section = document.querySelector("section.trade-stone-area") as HTMLElement;
    const heading = section.querySelector("h2") as HTMLElement;
    expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
  });
});
