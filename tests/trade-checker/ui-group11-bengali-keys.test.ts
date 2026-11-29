import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Task 11.14, Requirement 144: the keys that group 11 added to the Trade checker catalogues.
// Each new English entry is a plain string. Each new Bengali entry is a needs-review entry with the same
// {name} placeholders, written in Western digits, and no `ui.` key was added.
const NEW_KEYS: readonly string[] = [
  "trade.inputs.more",
  "trade.market-toggle.delivery",
  "trade.market-toggle.broker",
  "trade.chart.aria",
  "trade.chart.aria-no-break-even",
  "trade.chart.target",
  "trade.chart.target-no-r",
  "trade.chart.breakeven",
  "trade.chart.buy",
  "trade.chart.stop",
  "trade.chart.list-button",
];

function path(name: string): string {
  return fileURLToPath(new URL("../../apps/trade-checker/i18n/" + name, import.meta.url));
}
const enRaw = readFileSync(path("en.json"), "utf8");
const bnRaw = readFileSync(path("bn.json"), "utf8");
const en = JSON.parse(enRaw) as Record<string, unknown>;
const bn = JSON.parse(bnRaw) as Record<string, unknown>;

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "object" && value !== null && typeof (value as { text?: unknown }).text === "string") {
    return (value as { text: string }).text;
  }
  throw new Error("entry has no text");
}
function placeholders(text: string): string[] {
  return Array.from(new Set(text.match(/\{[^{}]+\}/g) ?? [])).sort();
}

describe("Group 11 catalogue keys (Requirement 144)", () => {
  it("has every new key in en.json as a plain string", () => {
    for (const key of NEW_KEYS) {
      expect(typeof en[key], key).toBe("string");
      expect((en[key] as string).length, key).toBeGreaterThan(0);
    }
  });

  it("has every new key in bn.json as a needs-review entry", () => {
    for (const key of NEW_KEYS) {
      const entry = bn[key] as { text?: unknown; review?: unknown } | undefined;
      expect(typeof entry, key).toBe("object");
      expect(typeof entry?.text, key).toBe("string");
      expect(entry?.review, key).toBe("needs-review");
    }
  });

  it("gives each new key the same {name} placeholders in English and Bengali", () => {
    // Hand-worked: "trade.chart.stop" is "Stop {price} · {loss} after costs", so both languages hold {loss} and {price}.
    expect(placeholders(textOf(en["trade.chart.stop"]))).toEqual(["{loss}", "{price}"]);
    for (const key of NEW_KEYS) {
      expect(placeholders(textOf(bn[key])), key).toEqual(placeholders(textOf(en[key])));
    }
  });

  it("adds no ui. key to either Trade checker catalogue", () => {
    expect(Object.keys(en).filter((key) => key.startsWith("ui."))).toEqual([]);
    expect(Object.keys(bn).filter((key) => key.startsWith("ui."))).toEqual([]);
  });

  it("uses no Bengali digit (U+09E6 to U+09EF) in any new entry", () => {
    for (const key of NEW_KEYS) {
      expect(textOf(en[key]), key).not.toMatch(/[\u09E6-\u09EF]/);
      expect(textOf(bn[key]), key).not.toMatch(/[\u09E6-\u09EF]/);
    }
  });

  it("has no byte-order mark in either file", () => {
    // Decoded as UTF-8, a byte-order mark would show as the character U+FEFF at the start.
    for (const raw of [enRaw, bnRaw]) {
      expect(raw.charCodeAt(0)).not.toBe(0xfeff);
    }
  });
});
