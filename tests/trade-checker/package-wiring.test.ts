import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const thisFile = fileURLToPath(new URL(import.meta.url)).replace(/\\/g, "/");
const repoRoot = thisFile.slice(0, thisFile.lastIndexOf("/tests/") + 1);
const appDir = `${repoRoot}apps/trade-checker/`;

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

describe("apps/trade-checker/package.json", () => {
  const appPackage = readJson(`${appDir}package.json`);

  it("has the expected name, private flag and module type", () => {
    expect(appPackage["name"]).toBe("trade-checker");
    expect(appPackage["private"]).toBe(true);
    expect(appPackage["type"]).toBe("module");
  });

  it("depends on skeleton, react and react-dom, with vite as the only devDependency", () => {
    expect(Object.keys(appPackage["dependencies"] as Record<string, string>).sort()).toEqual([
      "react",
      "react-dom",
      "skeleton",
    ]);
    expect(Object.keys(appPackage["devDependencies"] as Record<string, string>)).toEqual(["vite"]);
  });

  it("has the dev, build and preview scripts", () => {
    expect(appPackage["scripts"]).toEqual({ dev: "vite", build: "vite build", preview: "vite preview" });
  });
});

describe("apps/trade-checker/tsconfig.json", () => {
  const tsconfig = readJson(`${appDir}tsconfig.json`);
  const options = (tsconfig["compilerOptions"] ?? {}) as Record<string, unknown>;

  it("extends the skeleton config", () => {
    expect(tsconfig["extends"]).toBe("../../skeleton/tsconfig.json");
  });

  it("sets no lib and no target", () => {
    expect("lib" in options).toBe(false);
    expect("target" in options).toBe(false);
  });

  it("includes only src and fees", () => {
    expect(tsconfig["include"]).toEqual(["src", "fees"]);
  });
});

describe("root package.json", () => {
  it("type-checks both apps", () => {
    const scripts = readJson(`${repoRoot}package.json`)["scripts"] as Record<string, string>;
    expect(scripts["typecheck"]).toContain("-p apps/trade-checker");
    expect(scripts["typecheck"]).toContain("-p apps/physics");
  });

  it("type-checks the trade-checker ui folder", () => {
    const scripts = readJson(`${repoRoot}package.json`)["scripts"] as Record<string, string>;
    expect(scripts["typecheck"]).toContain("-p apps/trade-checker/ui");
  });
});

describe("package-lock.json", () => {
  const packages = readJson(`${repoRoot}package-lock.json`)["packages"] as Record<
    string,
    Record<string, unknown>
  >;

  it("lists the trade-checker workspace and its link", () => {
    expect(Object.keys(packages)).toContain("apps/trade-checker");
    expect(Object.keys(packages)).toContain("node_modules/trade-checker");
  });

  it("records skeleton, react and react-dom as dependencies and vite as the devDependency of the workspace", () => {
    const entry = packages["apps/trade-checker"] as Record<string, unknown>;
    expect(Object.keys(entry["dependencies"] as Record<string, string>).sort()).toEqual([
      "react",
      "react-dom",
      "skeleton",
    ]);
    expect(Object.keys(entry["devDependencies"] as Record<string, string>)).toEqual(["vite"]);
  });
});
