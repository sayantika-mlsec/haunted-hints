import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { strip } from "../helpers/scan";

const thisFile = fileURLToPath(new URL(import.meta.url)).replace(/\\/g, "/");
const repoRoot = thisFile.slice(0, thisFile.lastIndexOf("/tests/") + 1);
const appDir = `${repoRoot}apps/physics/`;
const testsDir = `${repoRoot}tests/physics/`;

function readText(path: string): string {
  return readFileSync(path, "utf8");
}

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readText(path)) as Record<string, unknown>;
}

function keysOf(value: unknown): string[] {
  return Object.keys(value as Record<string, string>).sort();
}

function major(range: string): string {
  return range.replace(/^[^0-9]*/, "").split(".")[0] ?? "";
}

const appPackage = readJson(`${appDir}package.json`);
const rootPackage = readJson(`${repoRoot}package.json`);
const appDeps = appPackage["dependencies"] as Record<string, string>;
const appDevDeps = appPackage["devDependencies"] as Record<string, string>;
const rootDevDeps = rootPackage["devDependencies"] as Record<string, string>;

describe("apps/physics/package.json", () => {
  it("has the expected name, private flag and module type", () => {
    expect(appPackage["name"]).toBe("physics");
    expect(appPackage["private"]).toBe(true);
    expect(appPackage["type"]).toBe("module");
  });

  it("has plain vite scripts", () => {
    expect(appPackage["scripts"]).toEqual({
      dev: "vite",
      build: "vite build",
      preview: "vite preview",
    });
  });

  it("has exactly the allowed dependency key sets", () => {
    expect(keysOf(appDeps)).toEqual(["react", "react-dom", "skeleton"]);
    expect(keysOf(appDevDeps)).toEqual(["vite"]);
  });

  it("uses the installed vite major", () => {
    const installed = readJson(`${repoRoot}node_modules/vite/package.json`)["version"] as string;
    expect(major(appDevDeps["vite"] as string)).toBe(major(installed));
  });

  it("uses the same react ranges as the root", () => {
    expect(appDeps["react"]).toBe(rootDevDeps["react"]);
    expect(appDeps["react-dom"]).toBe(rootDevDeps["react-dom"]);
  });
});

describe("apps/physics/tsconfig.json", () => {
  const tsconfig = readJson(`${appDir}tsconfig.json`);
  const options = tsconfig["compilerOptions"] as Record<string, unknown>;

  it("extends the skeleton config", () => {
    expect(tsconfig["extends"]).toBe("../../skeleton/tsconfig.json");
  });

  it("sets jsx and the DOM lib", () => {
    expect(options["jsx"]).toBe("react-jsx");
    expect(options["lib"]).toContain("DOM");
  });

  it("includes only App folders", () => {
    const include = tsconfig["include"] as string[];
    expect(include.length).toBeGreaterThan(0);
    for (const entry of include) {
      expect(entry).toMatch(/^(src|problems|i18n)(\/|$)/);
    }
  });
});

describe("apps/physics/vite.config.ts", () => {
  const text = readText(`${appDir}vite.config.ts`);

  it("sets a relative base", () => {
    expect(text).toContain('base: "./"');
  });

  it("has no dev proxy and no SSR option", () => {
    expect(text).not.toMatch(/proxy/i);
    expect(text).not.toMatch(/\bssr\b/i);
  });
});

describe("apps/physics/index.html", () => {
  const html = readText(`${appDir}index.html`);

  it("has exactly one root element", () => {
    expect(html.match(/id="root"/g)?.length).toBe(1);
  });

  it("has exactly one script, a module that loads src/main.tsx", () => {
    expect(html.match(/<script\b/g)?.length).toBe(1);
    const modules = html.match(/<script\b[^>]*type="module"[^>]*>/g) ?? [];
    expect(modules.length).toBe(1);
    expect(modules[0]).toMatch(/src="\/?src\/main\.tsx"/);
  });

  it("has no external src or href", () => {
    const urls = [...html.matchAll(/\b(?:src|href)="([^"]*)"/g)].map((m) => m[1] ?? "");
    for (const url of urls) {
      expect(url).not.toMatch(/^(?:[a-z][a-z0-9+.-]*:)?\/\//i);
    }
  });

  it("has the product name as its title", () => {
    expect(html.match(/<title>([^<]*)<\/title>/)?.[1]).toBe("Haunted Hints");
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true })
    .map((name) => `${dir}${String(name).replace(/\\/g, "/")}`)
    .filter((path) => /\.tsx?$/.test(path));
}

describe("apps/physics/src/main.tsx", () => {
  const text = readText(`${appDir}src/main.tsx`);
  it("imports skeleton/ui.css before ./physics.css", () => {
    const shared = text.indexOf('import "skeleton/ui.css"');
    const own = text.indexOf('import "./physics.css"');
    expect(shared).toBeGreaterThanOrEqual(0);
    expect(own).toBeGreaterThan(shared);
  });
  it("renders PhysicsApp in StrictMode with the real content and browser functions", () => {
    expect(text).toContain("<StrictMode>");
    expect(text).toContain("content={PHYSICS_CONTENT}");
    expect(text).toContain("readStartHash={readStartHash}");
    expect(text).toContain("applyTitle={applyDocumentTitle}");
    expect(text).toContain("getRootElement()");
  });
  it("is the only source file that imports CSS, and has no jsdom test", () => {
    for (const path of sourceFiles(`${appDir}src/`)) {
      if (path.endsWith("/src/main.tsx")) continue;
      expect(/import\s+(?:[^;]*?from\s+)?["'][^"']*\.css["']/.test(readText(path)), path).toBe(false);
    }
    expect(readdirSync(testsDir).filter((f) => /main/.test(f))).toEqual([]);
  });
});

describe("root package.json", () => {
  it("type-checks the physics app", () => {
    const scripts = rootPackage["scripts"] as Record<string, string>;
    expect(scripts["typecheck"]).toContain("-p apps/physics");
  });
});

describe("tests/physics files", () => {
  const files = readdirSync(testsDir);

  it("none writes to a path under skeleton", () => {
    const stems = ["writeFile", "appendFile", "rm", "mkdir", "rename", "copyFile"];
    const forbidden = stems.map((stem) => `${stem}Sync`);
    expect(forbidden).toHaveLength(6);
    let checked = 0;
    for (const file of files) {
      if (!/\.tsx?$/.test(file)) continue;
      const text = readText(`${testsDir}${file}`);
      checked += 1;
      const usesWrite = forbidden.some((name) => text.includes(name));
      const mentionsSkeleton = /skeleton\//.test(text) && usesWrite;
      expect(mentionsSkeleton, file).toBe(false);
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("Properties 1 to 18 each appear as a test title with a 120_000 timeout", () => {
    const texts = files
      .filter((f) => /\.test\.tsx?$/.test(f))
      .map((f) => readText(`${testsDir}${f}`));
    // The loop runs to 18 because Properties 15 to 18 (label size, label overlap, label
    // splitting and the battery label) are tested in label-fit.test.ts, in addition to Properties 1 to 14.
    for (let n = 1; n <= 18; n++) {
      const tag = `"Feature: physics-app, Property ${n}:`;
      let found = 0;
      for (const text of texts) {
        for (let at = text.indexOf(tag); at !== -1; at = text.indexOf(tag, at + 1)) {
          found += 1;
          // The timeout option follows the title within the same call.
          const tail = text.slice(at, at + 300);
          expect(tail, `Property ${n}`).toMatch(/timeout:\s*120_000/);
        }
      }
      expect(found, `Property ${n}`).toBeGreaterThan(0);
    }
  });

  it("every tsx test file starts with the jsdom line", () => {
    for (const file of files.filter((f) => f.endsWith(".test.tsx"))) {
      const firstLine = readText(`${testsDir}${file}`).split(/\r?\n/)[0];
      expect(firstLine, file).toBe("// @vitest-environment jsdom");
    }
  });
});

// Text check for optional parameters and default values in function
// signatures. A parameter list is a bracket pair followed by an optional
// return type and then `=>` or `{`, and not led by a control keyword.
function optionalParameterOffences(text: string): string[] {
  const { code } = strip(text);
  const found: string[] = [];
  for (let open = code.indexOf("("); open !== -1; open = code.indexOf("(", open + 1)) {
    let depth = 0;
    let close = open;
    for (; close < code.length; close++) {
      if (code[close] === "(") depth++;
      else if (code[close] === ")" && --depth === 0) break;
    }
    if (close >= code.length) continue;
    const before = code.slice(0, open).match(/([\w$]+)\s*$/)?.[1] ?? "";
    if (["if", "for", "while", "switch", "catch", "with"].includes(before)) continue;
    const after = code.slice(close + 1);
    if (!/^\s*(?::[^={};]*)?\s*(=>|\{)/.test(after)) continue;
    const params = code.slice(open + 1, close);
    if (/\?\s*:/.test(params)) found.push(`optional parameter in (${params.trim()})`);
    if (/(?<![=!<>])=(?![=>])/.test(params)) found.push(`default value in (${params.trim()})`);
  }
  return found;
}

describe("fixture and helper signatures", () => {
  it("flags optional parameters and default values in bad sources", () => {
    expect(optionalParameterOffences("export function f(a: number, b?: string): void {}")).toHaveLength(1);
    expect(optionalParameterOffences("export const g = (a: number, b = 2) => a + b;")).toHaveLength(1);
  });

  it("accepts clean sources", () => {
    const clean = [
      "export function f(a: number, b: string): void { if (a > 1) { return; } }",
      "export const g = (a: number, cb: (x: number) => number): number => cb(a);",
      "export const h = (list: number[]) => list.map((v) => v === 1);",
    ].join("\n");
    expect(optionalParameterOffences(clean)).toEqual([]);
  });

  it("has none in tests/physics fixtures or tests/helpers", () => {
    const helpersDir = `${repoRoot}tests/helpers/`;
    const fixturesDir = `${repoRoot}tests/fixtures/`;
    const oldFixtures = ["arithmetic.ts", "ui.ts"];
    const paths = [
      ...readdirSync(fixturesDir)
        .filter((f) => /\.tsx?$/.test(f) && !oldFixtures.includes(f))
        .map((f) => `${fixturesDir}${f}`),
      ...readdirSync(helpersDir)
        .filter((f) => /\.tsx?$/.test(f))
        .map((f) => `${helpersDir}${f}`),
    ];
    expect(paths.length).toBeGreaterThan(1);
    for (const path of paths) {
      expect(optionalParameterOffences(readText(path)), path).toEqual([]);
    }
  });
});
