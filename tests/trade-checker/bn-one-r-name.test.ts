import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

type Entry = string | { text: string; review?: string };

const path = new URL("../../apps/trade-checker/i18n/bn.json", import.meta.url);
const bn = JSON.parse(readFileSync(fileURLToPath(path), "utf8")) as Record<string, Entry>;
const textOf = (entry: Entry): string => (typeof entry === "string" ? entry : entry.text);

describe("the Bengali name of 1R", () => {
  it("leaves the old name nowhere in the Trade Bengali text", () => {
    const old = "\u09a6\u09be\u09ae\u09c7\u09b0 \u099d\u09c1\u0981\u0995\u09bf";
    expect(Object.values(bn).filter((entry) => textOf(entry).includes(old))).toEqual([]);
  });

  it("names 1R as the loss at the stop before costs in the tile and the output label", () => {
    const name = "\u0996\u09b0\u099a\u09c7\u09b0 \u0986\u0997\u09c7 \u09b8\u09cd\u099f\u09aa\u09c7 \u0995\u09cd\u09b7\u09a4\u09bf (1R)";
    expect(textOf(bn["trade.tile.risk"]!)).toBe(name);
    expect(textOf(bn["trade.output.price-risk"]!)).toBe(name);
  });

  it("keeps the placeholders of the cost warning and its threshold", () => {
    expect(textOf(bn["trade.warning.cost-of-risk"]!)).toContain("{observed}");
    expect(textOf(bn["trade.warning.cost-of-risk"]!)).toContain("{threshold}");
    expect(textOf(bn["trade.threshold.cost-of-risk"]!)).toContain("1R");
  });
});

describe("the tile title wrap", () => {
  // Hand-worked: a long Bengali label in a 360px page has less width than the label, so the title breaks anywhere
  // instead of running past the tile edge.
  const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
  it("lets the tile title wrap anywhere", () => {
    const block = cssBlocks(css).find((b) => b.selector.includes(".trade-tile-title") && b.media === null);
    expect(block).toBeDefined();
    expect(new Map(declarationsOf(block!.body)).get("overflow-wrap")).toBe("anywhere");
  });
});
