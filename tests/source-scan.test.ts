import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { scanSource, walkFiles } from "./helpers/scan";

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
    ["window in a UI file", "skeleton/src/ui/a.tsx", `const w = window;`, "window"],
    ["core file importing ui", "skeleton/src/x.ts", `import { Panel } from "./ui/index";`, "ui/index"],
    ["core file importing react.ts", "skeleton/src/x.ts", `import { useLessonEngine } from "./react";`, "react.ts"],
    ["UI file importing an engine value", "skeleton/src/ui/a.tsx", `import { createLessonEngine } from "../engine";`, "createLessonEngine"],
    ["UI file importing a namespace of the engine", "skeleton/src/ui/a.tsx", `import * as e from "../engine";`, "*"],
    ["UI file with /apps import", "skeleton/src/ui/a.tsx", `import { p } from "../../../apps/physics/p";`, "../../../apps/physics/p"],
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

  test("a UI file may import react", () => {
    expect(scanSource("skeleton/src/ui/a.tsx", `import { useState } from "react";`)).toEqual([]);
  });

  test("a UI file may import displayNumber from the engine", () => {
    expect(scanSource("skeleton/src/ui/a.tsx", `import { displayNumber } from "../index";`)).toEqual([]);
  });

  test("a UI file may import types from the engine", () => {
    expect(scanSource("skeleton/src/ui/a.tsx", `import type { State } from "../types";`)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The real source files
// ---------------------------------------------------------------------------

const srcDir = fileURLToPath(new URL("../skeleton/src/", import.meta.url));
const files = walkFiles(srcDir);

describe("skeleton/src obeys the source rules", () => {
  test("there are source files to scan", () => {
    expect(files).toContain("index.ts");
  });

  test.each(files)("%s has no offences", (file) => {
    const text = readFileSync(srcDir + file, "utf8");
    expect(scanSource(`skeleton/src/${file}`, text)).toEqual([]);
  });
});
