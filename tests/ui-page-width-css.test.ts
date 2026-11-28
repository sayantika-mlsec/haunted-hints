import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Requirement 87.7: the CSS text of skeleton/shell.css and the two app sheets fixes the column width,
// the gaps and the flex bases.
//
// Hand-worked example, 1440px window: side padding 2rem = 32px each side, so the column is
// 1440 - 2 x 32 = 1376px = 86rem, which is the cap. At 1600px the cap holds: min(1376, 1536) = 1376.
// At 360px (40rem or less, side padding 1rem = 16px): min(1376, 360 - 32) = 328px.
// Flex bases: Physics Stage 35rem = 560px, Card 26.25rem = 420px, gap 1.5rem = 24px, one row from
// 560 + 24 + 420 = 1004px. Trade Stage 23.75rem = 380px, Card 38.75rem = 620px, 380 + 24 + 620 = 1024px,
// and 38.75 / 23.75 = 1.63 (basis), with grow 2 against 1 the Card takes about twice the extra room.

const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));
const physics = cssBlocks(readTextFile("../apps/physics/src/physics.css", import.meta.url));
const trade = cssBlocks(readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url));

function decl(list: typeof shell, selector: string, property: string, media: "none" | "any" = "none"): string | undefined {
  return list
    .filter((b) => b.selector === selector && (media === "any" ? b.media !== null : b.media === null))
    .flatMap((b) => declarationsOf(b.body))
    .find(([p]) => p === property)?.[1];
}

describe("Shell page width and spacing (Requirement 87)", () => {
  test("the column is at most 86rem and centred, with a 2rem side padding that shrinks to 1rem", () => {
    expect(decl(shell, ".hh-shell", "--hh-shell-side")).toBe("2rem");
    expect(decl(shell, ".hh-shell", "width")).toBe("min(86rem, calc(100vw - 2 * var(--hh-shell-side)))");
    // Centred: half of 86rem is 43rem.
    expect(decl(shell, ".hh-shell", "margin-inline")).toBe("calc(50% - min(43rem, 50vw - var(--hh-shell-side)))");
    const narrow = shell.find((b) => b.selector === ".hh-shell" && b.media !== null);
    expect(narrow?.media).toContain("max-width: 40rem");
    expect(decl(shell, ".hh-shell", "--hh-shell-side", "any")).toBe("1rem");
  });

  test("the block padding is 1.5rem and the Shell gap is 1.25rem", () => {
    expect(decl(shell, ".hh-shell", "padding-block")).toBe("1.5rem 0");
    expect(decl(shell, ".hh-shell", "gap")).toBe("1.25rem");
  });

  test("the Body gap is 1.5rem and the two columns stretch to the same height", () => {
    expect(decl(shell, ".hh-shell__body", "gap")).toBe("1.5rem");
    expect(decl(shell, ".hh-shell__body", "align-items")).toBe("stretch");
  });

  test("the Stage and Card bases are custom properties, and the Card grow is one by default", () => {
    expect(decl(shell, ".hh-shell__stage", "flex")).toBe("1 1 var(--hh-stage-basis, 28rem)");
    expect(decl(shell, ".hh-shell__card", "flex")).toBe("var(--hh-card-grow, 1) 1 var(--hh-card-basis, 20rem)");
  });

  test("Physics sets Stage 35rem and Card 26.25rem and no Card grow", () => {
    expect(decl(physics, ".hh-shell", "--hh-stage-basis")).toBe("35rem");
    expect(decl(physics, ".hh-shell", "--hh-card-basis")).toBe("26.25rem");
    expect(decl(physics, ".hh-shell", "--hh-card-grow")).toBeUndefined();
  });

  test("Trade sets Stage 23.75rem, Card 38.75rem and Card grow 2", () => {
    expect(decl(trade, ".hh-shell", "--hh-stage-basis")).toBe("23.75rem");
    expect(decl(trade, ".hh-shell", "--hh-card-basis")).toBe("38.75rem");
    expect(decl(trade, ".hh-shell", "--hh-card-grow")).toBe("2");
  });
});
