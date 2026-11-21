import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { walkFiles } from "../helpers/scan";
import { scanTradeUiSource } from "../helpers/trade-app-scan";

// Source scan for every .ts and .tsx file under apps/trade-checker/ui.
// Each hit is "<path>: <name>" or "<path>:<line>: <name>".

const tsx = "apps/trade-checker/ui/a.tsx";
const ts = "apps/trade-checker/ui/a.ts";

const clean = `export const A = () => <p>{t("trade.title")}</p>;`;

describe("trade UI scan on in-memory sources", () => {
  it("reports a style attribute", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <p style={x}>{t("k")}</p>;`)).toEqual([`${tsx}: style`]);
  });
  it("passes a source with the word style only in a comment", () => {
    expect(scanTradeUiSource(tsx, `// style = none\n${clean}`)).toEqual([]);
  });

  it("reports a .style access", () => {
    expect(scanTradeUiSource(ts, `export const f = (e: HTMLElement) => e.style.width;`)).toEqual([`${ts}: style`]);
  });
  it("passes a source with no .style access", () => {
    expect(scanTradeUiSource(ts, `export const f = (e: HTMLElement) => e.id;`)).toEqual([]);
  });

  it("reports an inline colour in fill", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <rect fill="red" />;`)).toEqual([`${tsx}:1: fill="red"`]);
  });
  it("reports a hex colour string", () => {
    expect(scanTradeUiSource(ts, `export const c = "#ff8800";`)).toEqual([`${ts}: colour #ff8800`]);
  });
  it("passes fill with currentColor and a var()", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <g><rect fill="currentColor" /><rect stroke="var(--hh-x)" /></g>;`)).toEqual([]);
  });

  it("reports fetch", () => {
    expect(scanTradeUiSource(ts, `export const f = () => fetch("x");`)).toEqual([`${ts}: fetch`]);
  });
  it("reports fetch through globalThis", () => {
    expect(scanTradeUiSource(ts, `export const f = () => globalThis.fetch("x");`)).toEqual([`${ts}: fetch`]);
  });
  it("passes a property named fetch", () => {
    expect(scanTradeUiSource(ts, `export const f = (o: Record<string, number>) => o.fetch;`)).toEqual([]);
  });

  it("reports localStorage", () => {
    expect(scanTradeUiSource(ts, `export const f = () => localStorage.getItem("k");`)).toEqual([`${ts}: localStorage`]);
  });
  it("reports sessionStorage", () => {
    expect(scanTradeUiSource(ts, `export const f = () => sessionStorage.clear();`)).toEqual([`${ts}: sessionStorage`]);
  });
  it("reports document.cookie", () => {
    expect(scanTradeUiSource(ts, `export const f = () => document.cookie;`)).toEqual([`${ts}: document.cookie`]);
  });
  it("passes document and window, which the UI may use", () => {
    expect(scanTradeUiSource(ts, `export const f = () => document.getElementById("root") ?? window;`)).toEqual([]);
  });

  it("reports a Math use", () => {
    expect(scanTradeUiSource(ts, `export const f = (a: number) => Math.max(a, 1);`)).toEqual([`${ts}: Math.`]);
  });
  it("passes a source with no Math use", () => {
    expect(scanTradeUiSource(ts, `export const f = (a: number) => a + 1;`)).toEqual([]);
  });

  for (const w of ["toFixed", "toPrecision", "toLocaleString", "parseFloat", "parseInt"]) {
    it(`reports ${w}`, () => {
      expect(scanTradeUiSource(ts, `export const t = (x: number) => x.${w}(2);`)).toEqual([`${ts}: ${w}`]);
    });
  }
  it("reports Intl.NumberFormat", () => {
    expect(scanTradeUiSource(ts, `export const f = new Intl.NumberFormat("en");`)).toEqual([`${ts}: Intl.NumberFormat`]);
  });
  for (const f of ["round", "floor", "ceil"]) {
    it(`reports Math.${f}`, () => {
      expect(scanTradeUiSource(ts, `export const g = (x: number) => Math.${f}(x);`)).toEqual([`${ts}: Math.${f}`]);
    });
  }
  it("passes a source with BigInt arithmetic only", () => {
    expect(scanTradeUiSource(ts, `export const f = (a: bigint): bigint => a * 2n;`)).toEqual([]);
  });

  it("reports TODO in a comment", () => {
    expect(scanTradeUiSource(ts, `// TODO later\nexport const a = 1;`)).toEqual([`${ts}: TODO`]);
  });
  it("passes a source with no TODO", () => {
    expect(scanTradeUiSource(ts, `// done\nexport const a = 1;`)).toEqual([]);
  });

  it("reports a tabindex above 0", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <button tabIndex={2}>{t("k")}</button>;`)).toEqual([`${tsx}:1: tabindex=2`]);
  });
  it("reports a tabindex string above 0", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <button tabIndex="3">{t("k")}</button>;`)).toEqual([`${tsx}:1: tabindex=3`]);
  });
  it("passes tabindex 0 and -1", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <div><i tabIndex={0} /><b tabIndex={-1} /></div>;`)).toEqual([]);
  });

  it("reports hard-coded JSX text", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <p>Hello there</p>;`)).toEqual([`${tsx}:1: Hello there`]);
  });
  it("reports JSX text on the right line", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => (\n  <p>Hello</p>\n);`)).toEqual([`${tsx}:2: Hello`]);
  });
  it("passes JSX that shows only expressions", () => {
    expect(scanTradeUiSource(tsx, `export const A = () => <p>{t("trade.hello")} {x}</p>;`)).toEqual([]);
  });

  for (const attr of ["aria-label", "title", "alt", "placeholder"]) {
    it(`reports a hard-coded ${attr}`, () => {
      expect(scanTradeUiSource(tsx, `export const A = () => <img ${attr}="Some words" />;`)).toEqual([`${tsx}:1: ${attr}="Some words"`]);
    });
    it(`passes ${attr} set from the catalogue`, () => {
      expect(scanTradeUiSource(tsx, `export const A = () => <img ${attr}={t("trade.x")} />;`)).toEqual([]);
    });
  }

  it("reports an import of skeleton/src", () => {
    expect(scanTradeUiSource(ts, `import { x } from "skeleton/src/engine";`)).toEqual([`${ts}: skeleton/src/engine`]);
  });
  it("passes an import of the skeleton package", () => {
    expect(scanTradeUiSource(ts, `import { x } from "skeleton/react";`)).toEqual([]);
  });
  it("reports a relative import that leaves the app folder", () => {
    expect(scanTradeUiSource(ts, `import { x } from "../../physics/x";`)).toEqual([`${ts}: ../../physics/x`]);
  });
  it("passes a relative import inside the app folder", () => {
    expect(scanTradeUiSource(ts, `import { x } from "../src/index";\nimport { y } from "./other";`)).toEqual([]);
  });
});

describe("trade UI scan on the real files", () => {
  const repoRoot = fileURLToPath(new URL("../../", import.meta.url)).replace(/\\/g, "/");
  const uiDir = `${repoRoot}apps/trade-checker/ui/`;
  const files = walkFiles(uiDir).filter((f) => !/(^|\/)(node_modules|dist)\//.test(f));

  it("reads at least one file", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("finds no offence in any file", () => {
    const hits: string[] = [];
    for (const f of files) {
      hits.push(...scanTradeUiSource(`apps/trade-checker/ui/${f}`, readFileSync(uiDir + f, "utf8")));
    }
    expect(hits).toEqual([]);
  });
});
