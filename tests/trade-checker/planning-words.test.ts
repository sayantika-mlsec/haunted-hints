import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const thisFile = fileURLToPath(new URL(import.meta.url)).replace(/\\/g, "/");
const repoRoot = thisFile.slice(0, thisFile.lastIndexOf("/tests/") + 1);
const wordFile = `${repoRoot}tests/private/banned-words.txt`;

const SKIPPED_NAMES = ["banned-words.txt", ".gitignore"];
const SKIPPED_DIRS = ["node_modules", "dist"];

/** One word per line. Blank lines, `#` lines and a leading BOM are ignored. */
function parseWords(text: string): string[] {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  return clean
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
}

/** Reports each hit as `<path>:<line>: <word>`. Case-insensitive substring match. */
function scanText(path: string, text: string, words: readonly string[]): string[] {
  const hits: string[] = [];
  const lines = text.split(/\r?\n/);
  const lowered = words.map((w) => w.toLowerCase());
  lines.forEach((line, index) => {
    const low = line.toLowerCase();
    lowered.forEach((word, i) => {
      if (low.includes(word)) hits.push(`${path}:${index + 1}: ${words[i]}`);
    });
  });
  return hits;
}

function listFiles(dir: string, prefix: string): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = [];
  for (const rel of readdirSync(dir, { recursive: true })) {
    const norm = rel.replace(/\\/g, "/");
    const parts = norm.split("/");
    if (parts.some((p) => SKIPPED_DIRS.includes(p))) continue;
    if (SKIPPED_NAMES.includes(parts[parts.length - 1])) continue;
    let text: string;
    try {
      text = readFileSync(`${dir}${norm}`, "utf8");
    } catch {
      continue;
    }
    out.push({ path: `${prefix}${norm}`, text });
  }
  return out;
}

function readWordFile(): string | null {
  try {
    return readFileSync(wordFile, "utf8");
  } catch {
    return null;
  }
}

describe("word list parsing", () => {
  it("ignores blank lines, comment lines and a leading byte order mark", () => {
    const text = "\uFEFFzorblax\n\n# a comment\n   \nquimbo\r\n";
    expect(parseWords(text)).toEqual(["zorblax", "quimbo"]);
  });
});

describe("scan of in-memory sources", () => {
  const words = ["zorblax"];

  it("reports a bad source with path, line and word", () => {
    const hits = scanText("a/b.ts", "const x = 1;\n// the ZorBlax step\n", words);
    expect(hits).toEqual(["a/b.ts:2: zorblax"]);
  });

  it("reports nothing for a clean source", () => {
    expect(scanText("a/c.ts", "const x = 1;\nconst y = 2;\n", words)).toEqual([]);
  });

  it("does not turn a comment line in the word list into a word", () => {
    const parsed = parseWords("# zorblax\n");
    expect(scanText("a/d.ts", "zorblax\n", parsed)).toEqual([]);
  });

  it("does not turn a blank line in the word list into a word", () => {
    const parsed = parseWords("\n\n");
    expect(scanText("a/e.ts", "anything at all\n", parsed)).toEqual([]);
  });

  it("matches the first word when the list starts with a byte order mark", () => {
    const parsed = parseWords("\uFEFFzorblax\n");
    expect(scanText("a/f.ts", "zorblax\n", parsed)).toEqual(["a/f.ts:1: zorblax"]);
  });
});

describe("planning words in apps/trade-checker and tests/trade-checker", () => {
  it("finds no banned word in any file", (ctx) => {
    const raw = readWordFile();
    if (raw === null) {
      ctx.skip(
        "tests/private/banned-words.txt is missing. Maintainer: create it with one word per line.",
      );
      return;
    }
    const words = parseWords(raw);
    const files = [
      ...listFiles(`${repoRoot}apps/trade-checker/`, "apps/trade-checker/"),
      ...listFiles(`${repoRoot}tests/trade-checker/`, "tests/trade-checker/"),
    ];
    expect(files.length).toBeGreaterThan(0);
    const hits = files.flatMap((f) => scanText(f.path, f.text, words));
    expect(hits).toEqual([]);
  });
});
