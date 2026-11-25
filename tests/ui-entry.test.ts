import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import * as core from "skeleton";
import * as ui from "skeleton/react";

// Entry, package and environment checks (R1.11, R2.1 to R2.3, R18.1, R18.20, R18.21).
const read = (rel: string): string => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const readJson = (rel: string): Record<string, unknown> => JSON.parse(read(rel)) as Record<string, unknown>;

describe("package exports (R2.1)", () => {
  test("skeleton exports exactly the four mappings", () => {
    const pkg = readJson("../skeleton/package.json");
    expect(pkg.exports).toEqual({
      ".": "./src/index.ts",
      "./react": "./src/ui/index.ts",
      "./ui.css": "./src/ui/ui.css",
      "./tones": "./tones/index.ts",
    });
    expect(Object.keys(pkg.exports as object)).toHaveLength(4);
  });
});

describe("skeleton/react runtime exports (R1.11, R2.2)", () => {
  // Types are erased at runtime, so only values are listed.
  const expected = [
    "useLessonEngine",
    "useTranslate",
    "Button",
    "LanguageToggle",
    "AppRoot",
    "PredictScreen",
    "ObserveScreen",
    "ExplainScreen",
    "CompletedScreen",
    "PractisePanel",
    "Shell",
    "UI_KEYS",
  ];

  test("exports every listed item", () => {
    for (const name of expected) expect(ui, name).toHaveProperty(name);
  });

  test("exports nothing else at runtime", () => {
    // 12 listed names, so 12 runtime keys.
    expect(Object.keys(ui).sort()).toEqual([...expected].sort());
  });
});

describe("Core_Entry has no UI or hook (R2.3)", () => {
  test("skeleton and skeleton/react share no export name", () => {
    const shared = Object.keys(core).filter((name) => name in ui);
    expect(shared).toEqual([]);
  });
});

describe("test environment (R18.1, R18.20)", () => {
  test("vitest.config.ts defaults to node", () => {
    expect(read("../vitest.config.ts")).toMatch(/environment:\s*"node"/);
  });

  test("document is undefined under node", () => {
    expect(typeof globalThis.document).toBe("undefined");
  });

  const files = readdirSync(fileURLToPath(new URL("../tests", import.meta.url))).filter((f) => /\.test\.tsx?$/.test(f));
  // Built in two parts so Vitest does not read this file's own text as a docblock.
  const docblock = "// @vitest-" + "environment jsdom";
  const firstLine = (f: string): string => read(`./${f}`).split(/\r?\n/)[0] ?? "";

  test("every ui-*.test.tsx file starts with the jsdom docblock", () => {
    const uiTsx = files.filter((f) => /^ui-.*\.test\.tsx$/.test(f));
    expect(uiTsx.length).toBeGreaterThan(0);
    for (const f of uiTsx) expect(firstLine(f), f).toBe(docblock);
  });

  test("only files that render carry the docblock", () => {
    // Rendering files are the .tsx tests (react.test.tsx and ui-*.test.tsx). Every .ts test is pure.
    for (const f of files.filter((name) => name.endsWith(".test.ts"))) {
      expect(firstLine(f), f).not.toBe(docblock);
    }
  });
});

describe("no new dependency (R18.21)", () => {
  const sections = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
  const names = (pkg: Record<string, unknown>): string[] =>
    sections.flatMap((s) => Object.keys((pkg[s] as object | undefined) ?? {})).sort();

  test("skeleton package.json has only the react peer dependency", () => {
    expect(names(readJson("../skeleton/package.json"))).toEqual(["react"]);
  });
});
