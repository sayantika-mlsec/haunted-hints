import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Requirement 89.6: the Header sizes, the weight and the gap, read from the CSS text of skeleton/shell.css.
//
// Hand-worked: 2.25rem x 16 = 36px (pumpkin icon), 1.375rem x 16 = 22px (app name), 0.8125rem x 16 = 13px (subtitle),
// 5.5rem x 16 = 88px (Header_Moon, square), 1rem x 16 = 16px (gap between cells). The app name weight is 700.

const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));

function decl(selector: string, property: string): string | undefined {
  return shell
    .filter((b) => b.selector === selector && b.media === null)
    .flatMap((b) => declarationsOf(b.body))
    .find(([p]) => p === property)?.[1];
}

describe("Header sizes (Requirement 89)", () => {
  test("the pumpkin icon is 2.25rem square", () => {
    expect(decl(".hh-shell__title.hh-pumpkin::before", "width")).toBe("2.25rem");
    expect(decl(".hh-shell__title.hh-pumpkin::before", "height")).toBe("2.25rem");
  });

  test("the app name is 1.375rem, weight 700, in the heading font", () => {
    expect(decl(".hh-shell__title", "font-size")).toBe("1.375rem");
    expect(decl(".hh-shell__title", "font-weight")).toBe("700");
    expect(decl(".hh-shell__title", "font-family")).toBe("var(--hh-font-family-heading)");
  });

  test("the subtitle is 0.8125rem in the muted token", () => {
    expect(decl(".hh-shell__subtitle", "font-size")).toBe("0.8125rem");
    expect(decl(".hh-shell__subtitle", "color")).toBe("var(--hh-color-muted-text)");
  });

  test("the Header_Moon is 5.5rem square", () => {
    expect(decl(".hh-shell__moon", "width")).toBe("5.5rem");
    expect(decl(".hh-shell__moon", "height")).toBe("5.5rem");
  });

  test("the gap between Header cells is 1rem", () => {
    expect(decl(".hh-shell__header", "gap")).toBe("1rem");
  });
});
