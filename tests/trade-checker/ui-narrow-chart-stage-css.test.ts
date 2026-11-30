import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Items 4 and 5 of the browser check. jsdom has no layout, so the CSS text is read.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

describe("narrow-card chart panels", () => {
  it("pulls the three chart panels to the card edge under 20rem and trims their side padding", () => {
    const query = blocks.filter((b) => b.selector === "@container (width < 20rem)");
    expect(query).toHaveLength(1);
    const inner = cssBlocks(query[0]!.body);
    expect(inner).toHaveLength(1);
    expect(inner[0]!.selector.split(",").map((s) => s.trim())).toEqual([
      ".trade-chart-panel",
      ".trade-histogram",
      ".trade-account-panel",
    ]);
    expect(declarationsOf(inner[0]!.body)).toEqual([
      ["margin-inline", "-1.25rem"],
      ["padding-inline", "0.75rem"],
    ]);
  });

  it("is the last rule but one in the file, after the base chart rules", () => {
    expect(css.lastIndexOf("@container (width < 20rem)")).toBeGreaterThan(css.lastIndexOf(".trade-chart-list {"));
  });
});

describe("stage height", () => {
  it("lets the left panel keep its own height instead of stretching to the results", () => {
    const rule = blocks.find((b) => b.selector === ".hh-shell__body > .hh-shell__stage");
    expect(rule).toBeDefined();
    expect(rule!.media).toBeNull();
    expect(declarationsOf(rule!.body)).toEqual([["align-self", "flex-start"]]);
  });
});