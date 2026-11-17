import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { scanAppSource } from "../helpers/app-scan";
import { scanForbiddenTerms } from "../helpers/scan";

// ---------------------------------------------------------------------------
// scanAppSource on in-memory sources: one bad and one clean case per rule.
// ---------------------------------------------------------------------------

const BROWSER = "apps/physics/src/browser.ts";
const scan = (path: string, text: string): string[] => scanAppSource(path, text, BROWSER);
const OHM_SIGN = "\u2126";

type BadCase = [label: string, path: string, text: string, expected: string];

const badCases: BadCase[] = [
  ["relative import leaves the App", "apps/physics/src/a.ts", `import { x } from "../../trade-checker/x";`, "../../trade-checker/x"],
  ["import names skeleton/src", "apps/physics/src/a.ts", `import { x } from "skeleton/src/engine";`, "skeleton/src/engine"],
  ["JSX text with a letter", "apps/physics/src/a.tsx", `export const A = () => <p>Hello there</p>;`, "apps/physics/src/a.tsx:1: Hello there"],
  ["aria-label that is not a key", "apps/physics/src/a.tsx", `export const A = () => <p aria-label="Circuit" />;`, `apps/physics/src/a.tsx:1: aria-label="Circuit"`],
  ["title that is not a key", "apps/physics/src/a.tsx", `export const A = () => <p title="Tip" />;`, `apps/physics/src/a.tsx:1: title="Tip"`],
  ["alt that is not a key", "apps/physics/src/a.tsx", `export const A = () => <img alt="Bulb" />;`, `apps/physics/src/a.tsx:1: alt="Bulb"`],
  ["placeholder that is not a key", "apps/physics/src/a.tsx", `export const A = () => <input placeholder="Type" />;`, `apps/physics/src/a.tsx:1: placeholder="Type"`],
  ["style attribute", "apps/physics/src/a.tsx", `export const A = () => <p style={{ top: 1 }} />;`, "style"],
  [".style. access", "apps/physics/src/a.ts", `el.style.top = "1px";`, "style"],
  ["fill with hex", "apps/physics/src/a.tsx", `export const A = () => <path fill="#ff0000" />;`, `apps/physics/src/a.tsx:1: fill="#ff0000"`],
  ["stroke with a named colour", "apps/physics/src/a.tsx", `export const A = () => <path stroke="red" />;`, `apps/physics/src/a.tsx:1: stroke="red"`],
  ["fill with rgb(", "apps/physics/src/a.tsx", `export const A = () => <path fill="rgb(1,2,3)" />;`, `apps/physics/src/a.tsx:1: fill="rgb(1,2,3)"`],
  ["stroke with hsl(", "apps/physics/src/a.tsx", `export const A = () => <path stroke="hsl(1,2%,3%)" />;`, `apps/physics/src/a.tsx:1: stroke="hsl(1,2%,3%)"`],
  ["fetch", "apps/physics/src/a.ts", `await fetch("x");`, "fetch"],
  ["XMLHttpRequest", "apps/physics/src/a.ts", `new XMLHttpRequest();`, "XMLHttpRequest"],
  ["WebSocket", "apps/physics/src/a.ts", `new WebSocket("x");`, "WebSocket"],
  ["EventSource", "apps/physics/src/a.ts", `new EventSource("x");`, "EventSource"],
  ["sendBeacon", "apps/physics/src/a.ts", `sendBeacon("x");`, "sendBeacon"],
  ["localStorage", "apps/physics/src/a.ts", `localStorage.clear();`, "localStorage"],
  ["sessionStorage", "apps/physics/src/a.ts", `sessionStorage.clear();`, "sessionStorage"],
  ["indexedDB", "apps/physics/src/a.ts", `indexedDB.open("x");`, "indexedDB"],
  ["serviceWorker", "apps/physics/src/a.ts", `serviceWorker.register("x");`, "serviceWorker"],
  ["document.cookie in the browser file", BROWSER, `const c = document.cookie;`, "document.cookie"],
  ["https string", "apps/physics/src/a.ts", `const u = "https://example.org";`, "http"],
  ["http string in problems", "apps/physics/problems/a.ts", `const u = "http://example.org";`, "http"],
  ["http text in JSON", "apps/physics/i18n/en.json", `{"a": "see http://example.org"}`, "http"],
  ["https text in CSS", "apps/physics/src/a.css", `a { background: url(https://example.org/x.png); }`, "http"],
  ["https text in HTML", "apps/physics/index.html", `<a href="https://example.org">x</a>`, "http"],
  ["window outside the browser file", "apps/physics/src/a.ts", `const w = window;`, "window"],
  ["document outside the browser file", "apps/physics/src/a.ts", `document.title = "x";`, "document"],
  ["location outside the browser file", "apps/physics/src/a.ts", `const h = location;`, "location"],
  ["location.hash assignment", BROWSER, `location.hash = "x";`, "location.hash ="],
  ["history", "apps/physics/src/a.ts", `history.pushState(null, "", "x");`, "history"],
  ["onKeyDown", "apps/physics/src/a.tsx", `export const A = () => <p onKeyDown={f} />;`, "onKeyDown"],
  ["onKeyUp", "apps/physics/src/a.tsx", `export const A = () => <p onKeyUp={f} />;`, "onKeyUp"],
  ["onKeyPress", "apps/physics/src/a.tsx", `export const A = () => <p onKeyPress={f} />;`, "onKeyPress"],
  ["autoFocus", "apps/physics/src/a.tsx", `export const A = () => <input autoFocus />;`, "autoFocus"],
  ["banned number call", "apps/physics/src/a.ts", `const n = parseFloat(s);`, "parseFloat"],
  ["U+2126 in a source file", "apps/physics/src/a.ts", `const u = "5 ${OHM_SIGN}";`, "U+2126"],
  ["U+2126 in CSS", "apps/physics/src/a.css", `a::after { content: "${OHM_SIGN}"; }`, "U+2126"],
  ["U+2126 in JSON", "apps/physics/i18n/en.json", `{"a": "${OHM_SIGN}"}`, "U+2126"],
  ["U+2126 in HTML", "apps/physics/index.html", `<p>${OHM_SIGN}</p>`, "U+2126"],
  ["circuit value import from skeleton", "apps/physics/src/circuit/a.tsx", `import { useLanguage } from "skeleton/react";`, "useLanguage"],
  ["circuit bare import from skeleton", "apps/physics/src/circuit/a.ts", `import "skeleton";`, "skeleton"],
  ["global JSX type", "apps/physics/src/a.tsx", `export const f = (): JSX.Element => null;`, "JSX.Element"],
  ["feedback in practise", "apps/physics/src/practise/a.ts", `const f = state.feedback;`, "feedback"],
  ["hintLevel in practise", "apps/physics/src/practise/a.ts", `const h = state.hintLevel;`, "hintLevel"],
  ["Audio(", "apps/physics/src/a.ts", `const a = new Audio("x");`, "Audio("],
  ["<audio", "apps/physics/src/a.tsx", `export const A = () => <audio />;`, "<audio"],
  ["AudioContext", "apps/physics/src/a.ts", `const c = new AudioContext();`, "AudioContext"],
  ["physics zone imports skeleton", "apps/physics/src/physics/a.ts", `import { x } from "skeleton";`, "skeleton"],
  ["physics zone imports react", "apps/physics/src/physics/a.ts", `import { useState } from "react";`, "react"],
  ["physics zone imports react-dom", "apps/physics/src/physics/a.ts", `import { createRoot } from "react-dom/client";`, "react-dom/client"],
  ["toFixed in physics", "apps/physics/src/physics/a.ts", `const s = x.toFixed(2);`, "toFixed"],
  ["Math.round in physics", "apps/physics/src/physics/a.ts", `const s = Math.round(x);`, "Math.round"],
  ["Math.floor in physics", "apps/physics/src/physics/a.ts", `const s = Math.floor(x);`, "Math.floor"],
  ["Math.ceil in physics", "apps/physics/src/physics/a.ts", `const s = Math.ceil(x);`, "Math.ceil"],
];

describe("scanAppSource: bad sources are reported", () => {
  test.each(badCases)("%s", (_label, path, text, expected) => {
    const found = scan(path, text);
    const wanted = expected.startsWith("apps/") ? expected : `${path}: ${expected}`;
    expect(found).toContain(wanted);
  });

  test("a bad source in a Windows path is reported with posix separators", () => {
    expect(scan("apps\\physics\\src\\a.ts", "const w = window;")).toEqual(["apps/physics/src/a.ts: window"]);
  });

  test("the line number is the line of the JSX text", () => {
    const text = "export const A = () => (\n  <div>\n    <p>Hello</p>\n  </div>\n);";
    expect(scan("apps/physics/src/a.tsx", text)).toEqual(["apps/physics/src/a.tsx:3: Hello"]);
  });
});

const cleanCases: Array<[label: string, path: string, text: string]> = [
  ["relative import inside the App", "apps/physics/src/a.ts", `import { x } from "./b";\nimport { y } from "../problems/y";`],
  ["package imports", "apps/physics/src/a.tsx", `import { useState } from "react";\nimport { Panel } from "skeleton/react";`],
  [
    "JSX text only through keys and expressions",
    "apps/physics/src/a.tsx",
    `export const A = () => <p aria-label="physics.a.b" title="physics.a.c">{t("physics.a.d")} {n}</p>;`,
  ],
  ["generic type arguments are not JSX", "apps/physics/src/a.tsx", `const m: Array<string> = []; const n = useState<number>(0);`],
  ["a comparison is not JSX", "apps/physics/src/a.ts", `const ok = a < b && c > d;`],
  ["const named title", "apps/physics/src/a.tsx", `const title = "Some text";`],
  ["fill currentColor", "apps/physics/src/a.tsx", `export const A = () => <path fill="currentColor" stroke="currentColor" />;`],
  ["fill none and a custom property", "apps/physics/src/a.tsx", `export const A = () => <path fill="none" stroke="var(--hh-physics-wire)" />;`],
  ["network words in comments and strings", "apps/physics/src/a.ts", `// fetch localStorage window\nconst s = "fetch";`],
  ["window in the browser file", BROWSER, `export const h = (): string => window.location.hash;\ndocument.title = "x";`],
  ["a property named history", "apps/physics/src/a.ts", `const h = state.history;`],
  ["location in a property", "apps/physics/src/a.ts", `const h = item.location;`],
  ["circuit type-only import from skeleton", "apps/physics/src/circuit/a.tsx", `import type { Phase } from "skeleton";\nimport { type Lang } from "skeleton/react";`],
  ["React.JSX type", "apps/physics/src/a.tsx", `export const f = (): React.JSX.Element | null => null;`],
  ["feedback outside practise", "apps/physics/src/a.ts", `const f = state.feedback;`],
  ["practise without feedback or hintLevel", "apps/physics/src/practise/a.ts", `const b = model.budget;`],
  ["no audio", "apps/physics/src/a.tsx", `export const A = () => <p>{t("physics.a")}</p>;`],
  ["physics zone with plain maths", "apps/physics/src/physics/a.ts", `export const f = (v: number, r: number): number => v / r;`],
  ["Math.max outside physics", "apps/physics/src/a.ts", `const s = Math.max(1, 2);`],
  ["Omega sign U+03A9 is fine", "apps/physics/src/a.ts", `const u = "\u03A9";`],
  ["plain CSS, JSON and HTML", "apps/physics/src/a.css", `a { color: var(--hh-color-text); }`],
  ["JSON with a key", "apps/physics/i18n/en.json", `{"physics.a": "A value"}`],
  ["HTML without a link", "apps/physics/index.html", `<div id="root"></div>`],
];

describe("scanAppSource: clean sources are not reported", () => {
  test.each(cleanCases)("%s", (_label, path, text) => {
    expect(scan(path, text)).toEqual([]);
  });

  test("banned number calls are only checked in src/", () => {
    expect(scan("apps/physics/vite.config.ts", "const n = parseFloat(s);")).toEqual([]);
  });
});

describe("scanAppSource: the browser-file rule", () => {
  test("window in a file that is not the browser file is reported", () => {
    expect(scan("apps/physics/src/start-hash.ts", "const h = window.location.hash;")).toEqual([
      "apps/physics/src/start-hash.ts: window",
    ]);
  });

  test("the same text in the browser file is clean", () => {
    expect(scan(BROWSER, "const h = window.location.hash;")).toEqual([]);
  });

  test("the browser file is whatever path is passed in", () => {
    const other = "apps/physics/src/other.ts";
    expect(scanAppSource(other, "const t = document.title;", other)).toEqual([]);
    expect(scanAppSource(BROWSER, "const t = document.title;", other)).toEqual([`${BROWSER}: document`]);
  });
});

// ---------------------------------------------------------------------------
// The real App files
// ---------------------------------------------------------------------------

const thisFile = fileURLToPath(new URL(import.meta.url)).replace(/\\/g, "/");
const repoRoot = thisFile.slice(0, thisFile.lastIndexOf("/tests/") + 1);
const appDir = `${repoRoot}apps/physics/`;

const appFiles = (readdirSync(appDir, { recursive: true }) as string[])
  .map((f) => String(f).replace(/\\/g, "/"))
  .filter((f) => /\.(ts|tsx|css|json|html)$/.test(f))
  .filter((f) => !/(^|\/)(node_modules|dist|\.vite)(\/|$)/.test(f))
  .sort();

describe("apps/physics obeys the App source rules", () => {
  test("there are files to scan, of every kind", () => {
    for (const ext of [".ts", ".tsx", ".css", ".json", ".html"]) {
      expect(
        appFiles.some((f) => f.endsWith(ext)),
        `no ${ext} file found under apps/physics/`,
      ).toBe(true);
    }
  });

  test("the scan of every real file reports nothing", () => {
    const offences: string[] = [];
    for (const f of appFiles) {
      offences.push(...scanAppSource(`apps/physics/${f}`, readFileSync(appDir + f, "utf8"), BROWSER));
    }
    expect(offences).toEqual([]);
  });

  test("CSS, JSON and HTML text has no http://, https:// or U+2126", () => {
    const offences: string[] = [];
    for (const f of appFiles.filter((name) => /\.(css|json|html)$/.test(name))) {
      const text = readFileSync(appDir + f, "utf8");
      if (/https?:\/\//.test(text)) offences.push(`${f}: http`);
      if (text.includes(OHM_SIGN)) offences.push(`${f}: U+2126`);
    }
    expect(offences).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The existing skeleton scans keep their scope
// ---------------------------------------------------------------------------

describe("the existing skeleton scans are unchanged in what they scan", () => {
  const uiRules = readFileSync(`${repoRoot}tests/ui-source-rules.test.ts`, "utf8");
  const sourceScan = readFileSync(`${repoRoot}tests/source-scan.test.ts`, "utf8");

  test("the Forbidden_Terms scan reads only files under skeleton/src/ui/", () => {
    const calls = uiRules.split("\n").filter((line) => line.includes("scanForbiddenTerms(") && !line.includes("import"));
    expect(calls.some((line) => line.includes("skeleton/src/ui/${file}"))).toBe(true);
    expect(uiRules).toContain(`new URL("../skeleton/src/ui/", import.meta.url)`);
    expect(uiRules).toContain(`if (file.startsWith("ui/"))`);
  });

  test("neither file reads anything under apps/", () => {
    for (const text of [uiRules, sourceScan]) {
      expect(text).not.toMatch(/new URL\("\.\.\/apps/);
      expect(text).not.toMatch(/readFileSync\([^)]*apps/);
    }
  });

  test("scanForbiddenTerms still reports physics words, so apps/physics must stay out of its scope", () => {
    expect(scanForbiddenTerms("apps/physics/src/a.ts", "// bulb")).toEqual(["apps/physics/src/a.ts:1: bulb"]);
  });
});
