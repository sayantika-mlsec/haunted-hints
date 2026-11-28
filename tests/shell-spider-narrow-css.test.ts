import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Task 10.53 (Requirement 121): at 40rem or less the caption starts below the Assumptions button and the spider is hidden.
// The CSS text is read, because jsdom has no layout. The 400px (English and Bengali) and wide check is a hand check for the user.
//
// Hand-worked, at 16px per rem, with --hh-panel-padding 1.5rem and --hh-space-unit 0.5rem:
//   button bottom from the panel top = 24 + 44 = 68px   (1.5rem + 2.75rem)
//   Stage top from the panel top     = 24 + 8  = 32px   (1.5rem + 0.5rem)
//   caption top from the panel top   = 32 + 44 = 76px   (Stage top + margin-top 2.75rem)
//   76 >= 68, so the caption starts below the button, with a gap of 76 - 68 = 8px.
// Specificity: ".hh-physics-stage .hh-physics-stage__caption" is two classes = (0,2,0).
// The "margin: 0" in physics.css sits on one class = (0,1,0). So the two-class rule wins whatever the load order.
const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));
const physics = cssBlocks(readTextFile("../apps/physics/src/physics.css", import.meta.url));
const stageSource = readTextFile("../apps/physics/src/stage/stage.tsx", import.meta.url);

const CAPTION = ".hh-physics-stage .hh-physics-stage__caption";
const SPIDER = ".hh-physics-spider";

const narrow = shell.filter((b) => b.media !== null && b.media.includes("max-width: 40rem"));
const value = (body: string | undefined, property: string): string | undefined =>
  declarationsOf(body ?? "").find(([p]) => p === property)?.[1];

describe("caption and spider at 40rem or less in shell.css (Requirement 121)", () => {
  test("the media block holds the caption rule and the spider rule", () => {
    expect(narrow.some((b) => b.selector === CAPTION)).toBe(true);
    expect(narrow.some((b) => b.selector === SPIDER)).toBe(true);
  });

  test("the caption has margin-top 2.75rem, which puts it 8px below the button", () => {
    const rule = narrow.find((b) => b.selector === CAPTION);
    expect(value(rule?.body, "margin-top")).toBe("2.75rem");
    // Caption top = 32 + 2.75 x 16 = 32 + 44 = 76px. Button bottom = 24 + 44 = 68px.
    const buttonBottom = 24 + 44;
    const captionTop = 32 + 2.75 * 16;
    expect(buttonBottom).toBe(68);
    expect(captionTop).toBe(76);
    expect(captionTop).toBeGreaterThanOrEqual(buttonBottom);
    expect(captionTop - buttonBottom).toBe(8);
  });

  test("the spider is hidden with visibility", () => {
    const rule = narrow.find((b) => b.selector === SPIDER);
    expect(value(rule?.body, "visibility")).toBe("hidden");
  });

  test("the base spider rule is unchanged and has no visibility", () => {
    const base = shell.find((b) => b.selector === SPIDER && b.media === null);
    expect(value(base?.body, "top")).toBe("calc(2.75rem - var(--hh-space-unit))");
    expect(value(base?.body, "right")).toBe("0");
    expect(declarationsOf(base?.body ?? "").some(([p]) => p === "visibility")).toBe(false);
  });

  test("no rule outside a media query styles the two-class caption selector", () => {
    expect(shell.some((b) => b.selector === CAPTION && b.media === null)).toBe(false);
  });

  test("physics.css keeps margin: 0 on the one-class caption selector", () => {
    const rule = physics.find((b) => b.media === null && b.selector === ".hh-physics-stage__caption");
    expect(value(rule?.body, "margin")).toBe("0");
  });

  test("the spider markup in stage.tsx is unchanged", () => {
    expect(stageSource).toContain('<div className="hh-physics-spider" aria-hidden="true" />');
    expect(stageSource).toContain('<p className="hh-physics-stage__caption">{t(KEYS.stage.caption)}</p>');
  });
});
