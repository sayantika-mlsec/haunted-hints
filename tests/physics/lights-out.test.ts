import { describe, expect, it } from "vitest";
import { checkParity } from "skeleton";
import type { AnswerState } from "skeleton";
import { lightsOut } from "../../apps/physics/src/circuit/lights-out";
import { collectStructuralKeys, physicsKeyCatalogue } from "../fixtures/physics";

const STATES: AnswerState[] = ["pending", "wrong", "correct", "revealed"];

describe("lightsOut", () => {
  it("gives the four fixed results", () => {
    expect(lightsOut("pending")).toBe("dark");
    expect(lightsOut("wrong")).toBe("flicker");
    expect(lightsOut("correct")).toBe("lit");
    expect(lightsOut("revealed")).toBe("dark");
  });

  it("has all three Bulb_States in its image", () => {
    expect(new Set(STATES.map(lightsOut))).toEqual(new Set(["dark", "flicker", "lit"]));
  });
});

describe("KEYS", () => {
  const keys = collectStructuralKeys();

  it("includes the three ordinals", () => {
    expect(keys).toContain("physics.circuit.bulb-first");
    expect(keys).toContain("physics.circuit.bulb-second");
    expect(keys).toContain("physics.circuit.bulb-third");
  });

  it("has unique leaves that start with physics.", () => {
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(key.startsWith("physics."), key).toBe(true);
  });

  it("has no two keys that differ only by letter case", () => {
    expect(new Set(keys.map((key) => key.toLowerCase())).size).toBe(keys.length);
  });

  it("gives a catalogue that passes checkParity", () => {
    expect(checkParity(physicsKeyCatalogue(keys)).errors).toEqual([]);
  });
});
