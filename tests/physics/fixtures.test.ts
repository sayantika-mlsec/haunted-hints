import { describe, expect, it } from "vitest";
import { GRID, lists, permutations, seededStrings } from "../fixtures/physics";

describe("grid fixtures", () => {
  it("GRID holds the eight fixed values", () => {
    expect(GRID).toEqual([0.5, 1, 2, 3.3, 10, 47, 220, 1000]);
  });

  it("lists(1, 3, GRID) has every list of length 1 to 3", () => {
    // 8^1 + 8^2 + 8^3 = 8 + 64 + 512 = 584
    const all = lists(1, 3, GRID);
    expect(all).toHaveLength(584);
    expect(all[0]).toEqual([0.5]);
    expect(all[8]).toEqual([0.5, 0.5]);
    expect(new Set(all.map((l) => l.join(","))).size).toBe(584);
  });

  it("permutations of three distinct items has 6 entries", () => {
    // 3! = 3 x 2 x 1 = 6
    const all = permutations(["a", "b", "c"]);
    expect(all).toHaveLength(6);
    expect(new Set(all.map((p) => p.join(""))).size).toBe(6);
  });

  it("seededStrings repeats for one seed and differs for another", () => {
    const first = seededStrings(7, 20, "abcdef");
    expect(first).toHaveLength(20);
    expect(seededStrings(7, 20, "abcdef")).toEqual(first);
    expect(seededStrings(8, 20, "abcdef")).not.toEqual(first);
  });
});
