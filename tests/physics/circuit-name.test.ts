import { describe, expect, it } from "vitest";
import { translate } from "skeleton";
import { circuitAccessibleName } from "../../apps/physics/src/circuit/circuit-name";
import type { BulbModel, BulbState, Brightness, CircuitModel } from "../../apps/physics/src/circuit/types";
import { collectStructuralKeys, markerT, physicsKeyCatalogue } from "../fixtures/physics";

function bulb(id: string, state: BulbState, brightness: Brightness, text: string | null): BulbModel {
  return {
    id,
    state,
    brightness,
    label: text === null ? { kind: "unknown" } : { kind: "text", text },
  };
}

function model(bulbs: BulbModel[], ammeterText: string | null): CircuitModel {
  return { arrangement: bulbs.length === 1 ? "single" : "parallel", bulbs, ammeterText, batteryLabel: null, replayToken: "t" };
}

const FIRST = "[physics.circuit.bulb-first]";
const SECOND = "[physics.circuit.bulb-second]";
const THIRD = "[physics.circuit.bulb-third]";
const PLAIN = "[physics.circuit.bulb]";

describe("circuitAccessibleName", () => {
  it("names one bulb with the plain bulb key and no ordinal", () => {
    const name = circuitAccessibleName(model([bulb("b1", "dark", "normal", "6 Ω")], null), markerT);
    expect(name).toBe(
      "[physics.circuit.name.single] [physics.circuit.bulb] 6 Ω [physics.circuit.state.dark]",
    );
    expect(name).not.toContain("bulb-first");
  });

  it("uses ordinals in list order for two and three bulbs, without the plain key", () => {
    const two = circuitAccessibleName(
      model([bulb("b1", "dark", "normal", "a"), bulb("b2", "dark", "normal", "b")], null),
      markerT,
    );
    expect(two.indexOf(FIRST)).toBeGreaterThanOrEqual(0);
    expect(two.indexOf(SECOND)).toBeGreaterThan(two.indexOf(FIRST));
    expect(two).not.toContain(THIRD);
    expect(two).not.toContain(PLAIN);

    const three = circuitAccessibleName(
      model(
        [bulb("b1", "dark", "normal", "a"), bulb("b2", "dark", "normal", "b"), bulb("b3", "dark", "normal", "c")],
        null,
      ),
      markerT,
    );
    expect(three.indexOf(THIRD)).toBeGreaterThan(three.indexOf(SECOND));
    expect(three).not.toContain(PLAIN);
  });

  it("gives different names to two bulbs with equal labels", () => {
    const m = model([bulb("b1", "dark", "normal", "6 Ω"), bulb("b2", "dark", "normal", "6 Ω")], null);
    const name = circuitAccessibleName(m, markerT);
    expect(name).toContain(FIRST + " 6 Ω");
    expect(name).toContain(SECOND + " 6 Ω");
    const swapped = circuitAccessibleName(
      model([bulb("b1", "lit", "normal", "6 Ω"), bulb("b2", "dark", "normal", "6 Ω")], null),
      markerT,
    );
    expect(swapped).not.toBe(name);
  });

  it("gives pairwise different names to the four looks of one bulb in en and bn", () => {
    const catalogues = physicsKeyCatalogue(collectStructuralKeys());
    const looks: [BulbState, Brightness][] = [
      ["dark", "normal"],
      ["flicker", "normal"],
      ["lit", "normal"],
      ["lit", "bright"],
    ];
    for (const language of ["en", "bn"]) {
      const t = (key: string): string => translate(catalogues, key, language);
      const names = looks.map(([state, brightness]) =>
        circuitAccessibleName(model([bulb("b1", state, brightness, "6 Ω")], null), t),
      );
      expect(new Set(names).size, language).toBe(4);
    }
  });

  it("uses the unknown-value key for an unknown bulb, with no marker text", () => {
    const name = circuitAccessibleName(model([bulb("b1", "dark", "normal", null)], null), markerT);
    expect(name).toContain("[physics.circuit.unknown-value]");
    expect(name).not.toContain("unknown-marker");
    expect(name).not.toMatch(/[0-9]/);
  });

  it("adds the ammeter part only when the text is not null", () => {
    const without = circuitAccessibleName(model([bulb("b1", "lit", "normal", "6 Ω")], null), markerT);
    expect(without).not.toContain("ammeter");
    const withText = circuitAccessibleName(model([bulb("b1", "lit", "normal", "6 Ω")], "2 A"), markerT);
    expect(withText.endsWith("[physics.circuit.ammeter] 2 A")).toBe(true);
  });

  it("adds the brightness key only for a lit bulb", () => {
    const lit = circuitAccessibleName(model([bulb("b1", "lit", "bright", "x")], null), markerT);
    expect(lit).toContain("[physics.circuit.brightness.bright]");
    const dark = circuitAccessibleName(model([bulb("b1", "dark", "bright", "x")], null), markerT);
    expect(dark).not.toContain("brightness");
  });

  it("throws for four bulbs", () => {
    const four = model(
      [1, 2, 3, 4].map((n) => bulb("b" + String(n), "dark", "normal", "x")),
      null,
    );
    expect(() => circuitAccessibleName(four, markerT)).toThrow(Error);
  });
});
