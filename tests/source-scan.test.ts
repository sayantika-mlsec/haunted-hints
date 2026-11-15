import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// ---------------------------------------------------------------------------
// scanSource: a small static check of skeleton source text.
// It reports "<path>: <name>" for each offence (one line per file and name).
// ---------------------------------------------------------------------------

const FORBIDDEN_GLOBALS = [
  "window",
  "document",
  "navigator",
  "localStorage",
  "sessionStorage",
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
];

interface Stripped {
  /** Source with comments removed and every string body replaced by a marker. */
  code: string;
  /** The string bodies, indexed by the marker number. */
  strings: string[];
}

/**
 * Removes comments and replaces each string or template literal with
 * `"§<n>"`, so words in comments or strings are never scanned as code
 * while import specifiers stay recoverable from `strings[n]`.
 * Template `${...}` parts are treated as part of the string (not scanned).
 */
function strip(text: string): Stripped {
  const strings: string[] = [];
  let code = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") i++;
    } else if (c === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end === -1 ? text.length : end + 2;
      // Keep newlines so the layout stays similar.
      code += text.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      let body = "";
      while (j < text.length && text[j] !== c) {
        if (text[j] === "\\") {
          body += text[j + 1] ?? "";
          j += 2;
        } else {
          body += text[j];
          j++;
        }
      }
      strings.push(body);
      code += `"§${strings.length - 1}"`;
      i = j + 1;
    } else {
      code += c;
      i++;
    }
  }
  return { code, strings };
}

/** Every module specifier used by import, export-from, dynamic import or require. */
function specifiers({ code, strings }: Stripped): string[] {
  const found: string[] = [];
  const patterns = [
    /\bfrom\s*"§(\d+)"/g, // import x from "m"; export * from "m"
    /\bimport\s*"§(\d+)"/g, // import "m"
    /\bimport\s*\(\s*"§(\d+)"/g, // import("m")
    /\brequire\s*\(\s*"§(\d+)"/g, // require("m")
  ];
  for (const re of patterns) {
    for (const m of code.matchAll(re)) found.push(strings[Number(m[1])] ?? "");
  }
  return found;
}

export function scanSource(path: string, text: string): string[] {
  const file = path.replace(/\\/g, "/");
  const stripped = strip(text);
  const names = new Set<string>();

  for (const spec of specifiers(stripped)) {
    if (/(^|\/)apps(\/|$)/.test(spec)) names.add(spec);
    const isReact = /^react(-dom)?(\/|$)/.test(spec);
    if (isReact && !file.endsWith("src/react.ts")) names.add(spec);
    if (file.endsWith("src/index.ts") && /^\.{1,2}\/(.*\/)?react(\.ts)?$/.test(spec)) {
      names.add("react.ts");
    }
  }

  for (const g of FORBIDDEN_GLOBALS) {
    // Word boundary, and not a property access such as obj.window.
    const bare = new RegExp(`(?<![.\\w$])${g}(?![\\w$])`);
    if (bare.test(stripped.code)) names.add(g);
    // Explicit global-object access, such as globalThis.fetch.
    const viaGlobal = new RegExp(`\\b(?:globalThis|self|global)\\s*\\??\\.\\s*${g}(?![\\w$])`);
    if (viaGlobal.test(stripped.code)) names.add(g);
  }

  return [...names].map((n) => `${file}: ${n}`);
}

// ---------------------------------------------------------------------------
// scanSource on in-memory strings
// ---------------------------------------------------------------------------

describe("scanSource: bad sources are reported with file and name", () => {
  const badCases: Array<[string, string, string, string]> = [
    ["static import of /apps", "skeleton/src/a.ts", `import x from "../../apps/physics/x";`, "../../apps/physics/x"],
    ["absolute /apps import", "skeleton/src/a.ts", `import { y } from "/apps/trade-checker/y";`, "/apps/trade-checker/y"],
    ["side-effect import of /apps", "skeleton/src/a.ts", `import "../apps/p/z";`, "../apps/p/z"],
    ["export-from /apps", "skeleton/src/a.ts", `export * from "../apps/p/z";`, "../apps/p/z"],
    ["dynamic import of /apps", "skeleton/src/a.ts", `const m = await import("../apps/p/m");`, "../apps/p/m"],
    ["require of /apps", "skeleton/src/a.ts", `const m = require("../apps/p/m");`, "../apps/p/m"],
    ["react import outside react.ts", "skeleton/src/b.ts", `import { useState } from "react";`, "react"],
    ["react-dom import outside react.ts", "skeleton/src/b.ts", `import { createRoot } from "react-dom/client";`, "react-dom/client"],
    ["dynamic react import", "skeleton/src/b.ts", `const r = import("react");`, "react"],
    ["window", "skeleton/src/c.ts", `const w = window;`, "window"],
    ["document", "skeleton/src/c.ts", `document.title = "x";`, "document"],
    ["navigator", "skeleton/src/c.ts", `const l = navigator.language;`, "navigator"],
    ["localStorage", "skeleton/src/c.ts", `localStorage.setItem("k", "v");`, "localStorage"],
    ["sessionStorage", "skeleton/src/c.ts", `sessionStorage.clear();`, "sessionStorage"],
    ["fetch", "skeleton/src/d.ts", `await fetch("/x");`, "fetch"],
    ["XMLHttpRequest", "skeleton/src/d.ts", `const r = new XMLHttpRequest();`, "XMLHttpRequest"],
    ["WebSocket", "skeleton/src/d.ts", `const s = new WebSocket("ws://x");`, "WebSocket"],
    ["EventSource", "skeleton/src/d.ts", `const s = new EventSource("/e");`, "EventSource"],
    ["globalThis.fetch", "skeleton/src/d.ts", `globalThis.fetch("/x");`, "fetch"],
    ["index.ts importing react.ts", "skeleton/src/index.ts", `export * from "./react";`, "react.ts"],
    ["index.ts importing react.ts with extension", "skeleton/src/index.ts", `export { useLessonEngine } from "./react.ts";`, "react.ts"],
  ];

  test.each(badCases)("%s", (_label, path, text, name) => {
    const found = scanSource(path, text);
    expect(found).toContain(`${path}: ${name}`);
  });

  test("Windows path separators are normalised in the report", () => {
    expect(scanSource("skeleton\\src\\c.ts", "window.x;")).toEqual(["skeleton/src/c.ts: window"]);
  });
});

describe("scanSource: clean sources are not flagged", () => {
  test("react.ts may import react, react-dom only there", () => {
    expect(scanSource("skeleton/src/react.ts", `import { useSyncExternalStore } from "react";`)).toEqual([]);
  });

  test("words in comments and strings are ignored", () => {
    const text = [
      "// uses window and fetch and import x from '../apps/a'",
      "/* document, navigator, localStorage",
      "   require('../apps/b') */",
      `const msg = "call fetch on window";`,
      "const t = `document ${1}`;",
    ].join("\n");
    expect(scanSource("skeleton/src/e.ts", text)).toEqual([]);
  });

  test("property accesses and longer identifiers are not flagged", () => {
    const text = [
      "const a = obj.window;",
      "const b = obj?.document;",
      "const c = windowSize + fetchCount + myfetch;",
      "const d = $window;",
    ].join("\n");
    expect(scanSource("skeleton/src/e.ts", text)).toEqual([]);
  });

  test("imports of sibling modules and node-style names are fine", () => {
    const text = `import { a } from "./types";\nimport b from "./apps-list";\nimport r from "./reactor";`;
    expect(scanSource("skeleton/src/index.ts", text)).toEqual([]);
  });

  test("index.ts is only flagged for react.ts, not for other modules", () => {
    expect(scanSource("skeleton/src/index.ts", `export * from "./update";`)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The real source files
// ---------------------------------------------------------------------------

const srcDir = fileURLToPath(new URL("../skeleton/src/", import.meta.url));
const files = readdirSync(srcDir).filter((f) => /\.tsx?$/.test(f));

describe("skeleton/src obeys the source rules", () => {
  test("there are source files to scan", () => {
    expect(files).toContain("index.ts");
  });

  test.each(files)("%s has no offences", (file) => {
    const text = readFileSync(srcDir + file, "utf8");
    expect(scanSource(`skeleton/src/${file}`, text)).toEqual([]);
  });
});
