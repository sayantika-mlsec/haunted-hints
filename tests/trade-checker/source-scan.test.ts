import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FORBIDDEN_GLOBALS, resolveSpecifier, specifiers, strip, walkFiles } from "../helpers/scan";

// Source scan for every .ts file under apps/trade-checker. Each hit is
// reported as "<path>: <name>". Paths are relative to the app folder.

const RATE_FILE = "fees/rates.ts";
const BANNED_NAMES = ["toFixed", "toPrecision", "toLocaleString", "parseFloat", "parseInt"];

/** Indexes of the string bodies that are the value of a field named `source`. */
function sourceFieldStrings(code: string): Set<number> {
  const indexes = new Set<number>();
  for (const m of code.matchAll(/(?<![\w$.])source\s*:\s*"§(\d+)"/g)) indexes.add(Number(m[1]));
  return indexes;
}

/** A string that has a letter and a space reads like a sentence. */
const looksLikeSentence = (s: string): boolean => /[A-Za-z]/.test(s) && s.includes(" ");

export function scanAppFile(path: string, text: string): string[] {
  const file = path.replace(/\\/g, "/");
  const stripped = strip(text);
  const { code, strings } = stripped;
  const names = new Set<string>();

  for (const spec of specifiers(stripped)) {
    if (spec.includes("skeleton/src")) names.add(spec);
    if (/^react(-dom)?(\/|$)/.test(spec)) names.add(spec);
    const resolved = resolveSpecifier(file, spec);
    if (resolved !== null && (resolved === ".." || resolved.startsWith("../"))) names.add(spec);
  }

  for (const g of FORBIDDEN_GLOBALS) {
    if (new RegExp(`(?<![.\\w$])${g}(?![\\w$])`).test(code)) names.add(g);
    if (new RegExp(`\\b(?:globalThis|self|global)\\s*\\??\\.\\s*${g}(?![\\w$])`).test(code)) names.add(g);
  }

  if (/(?<![\w$.])style\s*=/.test(code) || /\.\s*style\b/.test(code)) names.add("style");
  if (/TODO/.test(text)) names.add("TODO");

  for (const w of BANNED_NAMES) {
    if (new RegExp(`(?<![\\w$])${w}(?![\\w$])`).test(code)) names.add(w);
  }
  if (/\bIntl\s*\.\s*NumberFormat\b/.test(code)) names.add("Intl.NumberFormat");
  if (/(?<![\w$.])Math\s*\./.test(code)) names.add("Math.");

  // Only the value of the field named source, in the Rate_File, may be a sentence.
  const exempt = file === RATE_FILE ? sourceFieldStrings(code) : new Set<number>();
  if (strings.some((s, i) => !exempt.has(i) && looksLikeSentence(s))) names.add("sentence");

  return [...names].map((n) => `${file}: ${n}`);
}

describe("app source scan on in-memory sources", () => {
  const src = "src/a.ts";

  it("reports an import that leaves the app folder", () => {
    expect(scanAppFile(src, `import { x } from "../../physics/x";`)).toEqual([`${src}: ../../physics/x`]);
  });
  it("passes an import inside the app folder", () => {
    expect(scanAppFile(src, `import { x } from "../fees/rates";`)).toEqual([]);
  });

  it("reports an import that names skeleton/src", () => {
    expect(scanAppFile(src, `import { x } from "skeleton/src/engine";`)).toEqual([`${src}: skeleton/src/engine`]);
  });
  it("passes an import of the skeleton package", () => {
    expect(scanAppFile(src, `import { displayNumber } from "skeleton";`)).toEqual([]);
  });

  it("reports a react import", () => {
    expect(scanAppFile(src, `import { useState } from "react";`)).toEqual([`${src}: react`]);
  });
  it("reports a react-dom import", () => {
    expect(scanAppFile(src, `import { createRoot } from "react-dom/client";`)).toEqual([`${src}: react-dom/client`]);
  });
  it("passes a source with no react import", () => {
    expect(scanAppFile(src, `export const reactive = 1;`)).toEqual([]);
  });

  it("reports a forbidden global", () => {
    expect(scanAppFile(src, `const w = window;`)).toEqual([`${src}: window`]);
  });
  it("reports a forbidden global through globalThis", () => {
    expect(scanAppFile(src, `await globalThis.fetch("x");`)).toEqual([`${src}: fetch`]);
  });
  it("passes a property that shares a global name", () => {
    expect(scanAppFile(src, `const w = box.window;`)).toEqual([]);
  });

  it("reports a style attribute", () => {
    expect(scanAppFile(src, `const a = <p style={x} />;`)).toEqual([`${src}: style`]);
  });
  it("passes a source with the word style only in a comment", () => {
    expect(scanAppFile(src, `// style = none\nexport const a = 1;`)).toEqual([]);
  });

  it("reports TODO in a comment", () => {
    expect(scanAppFile(src, `// TODO later\nexport const a = 1;`)).toEqual([`${src}: TODO`]);
  });
  it("passes a source with no TODO", () => {
    expect(scanAppFile(src, `// done\nexport const a = 1;`)).toEqual([]);
  });

  for (const w of BANNED_NAMES) {
    it(`reports ${w}`, () => {
      expect(scanAppFile(src, `export const t = (x: number) => x.${w}(2);`)).toEqual([`${src}: ${w}`]);
    });
  }
  it("reports Intl.NumberFormat", () => {
    expect(scanAppFile(src, `export const f = new Intl.NumberFormat("en");`)).toEqual([`${src}: Intl.NumberFormat`]);
  });
  it("passes a source with BigInt arithmetic only", () => {
    expect(scanAppFile(src, `export const f = (a: bigint): bigint => a * 2n;`)).toEqual([]);
  });

  it("reports a Math use", () => {
    expect(scanAppFile(src, `export const f = (a: number) => Math.max(a, 1);`)).toEqual([`${src}: Math.`]);
  });
  it("passes a source with no Math use", () => {
    expect(scanAppFile(src, `export const f = (a: number) => a + 1;`)).toEqual([]);
  });

  it("reports a sentence literal in another field of the Rate_File", () => {
    const text = `export const R = [{ source: "Zerodha", note: "Some words here" }];`;
    expect(scanAppFile(RATE_FILE, text)).toEqual([`${RATE_FILE}: sentence`]);
  });
  it("passes a source value with spaces in the Rate_File", () => {
    const text = `export const R = [{ source: "NSE and Zerodha", sourceUrl: null }];`;
    expect(scanAppFile(RATE_FILE, text)).toEqual([]);
  });
  it("reports the same source value in any other file", () => {
    const text = `export const R = [{ source: "NSE and Zerodha" }];`;
    expect(scanAppFile("src/other.ts", text)).toEqual([`src/other.ts: sentence`]);
  });
  it("passes a single-token message", () => {
    expect(scanAppFile(src, `export const m = "rate-missing:abc";`)).toEqual([]);
  });
  it("reports a message with a space", () => {
    expect(scanAppFile(src, `export const m = "rate missing";`)).toEqual([`${src}: sentence`]);
  });
});

describe("app source scan on the real files", () => {
  const repoRoot = fileURLToPath(new URL("../../", import.meta.url)).replace(/\\/g, "/");
  const appDir = `${repoRoot}apps/trade-checker/`;
  const files = walkFiles(appDir).filter((f) => f.endsWith(".ts") && !/(^|\/)(node_modules|dist)\//.test(f) && !f.startsWith("ui/"));

  it("reads at least one file, the Rate_File included", () => {
    expect(files.length).toBeGreaterThan(0);
    expect(files).toContain(RATE_FILE);
  });

  it("finds no offence in any file", () => {
    const hits: string[] = [];
    for (const f of files) hits.push(...scanAppFile(f, readFileSync(appDir + f, "utf8")));
    expect(hits).toEqual([]);
  });
});
