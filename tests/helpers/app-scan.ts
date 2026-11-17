import { posix } from "node:path";
import { FORBIDDEN_GLOBALS, scanBannedCalls, specifiers, strip } from "./scan";
import type { Stripped } from "./scan";

// ---------------------------------------------------------------------------
// Static source scan for the Physics App. Not a test file, so Vitest does not
// run it. Paths are repo-relative, such as "apps/physics/src/app.tsx".
// Each offence is reported as "<path>: <name>" or "<path>:<line>: <name>".
// ---------------------------------------------------------------------------

const APP_ROOT = "apps/physics/";

const normPath = (p: string): string => p.replace(/\\/g, "/");

/** Line number (1-based) of a position in stripped code, counting lines inside string bodies. */
function lineAt({ code, strings }: Stripped, index: number): number {
  const head = code.slice(0, index);
  let line = 1;
  for (const ch of head) if (ch === "\n") line++;
  for (const m of head.matchAll(/"§(\d+)"/g)) {
    for (const ch of strings[Number(m[1])] ?? "") if (ch === "\n") line++;
  }
  return line;
}

const isIdentChar = (c: string | undefined): boolean => c !== undefined && /[\w$]/.test(c);

/** A "<" that opens a JSX tag or fragment, not a generic or a comparison. */
function startsTag(code: string, i: number): boolean {
  if (code[i] !== "<") return false;
  const next = code[i + 1];
  if (next === undefined || !(/[A-Za-z]/.test(next) || next === ">")) return false;
  const prev = code[i - 1];
  return !(isIdentChar(prev) || prev === ")" || prev === "]");
}

interface JsxText {
  index: number;
  text: string;
}

/** JSX child text that contains a letter. Text inside `{...}` is code and is not text. */
function jsxTexts(code: string): JsxText[] {
  const found: JsxText[] = [];
  let i = 0;

  function skipExpression(start: number): number {
    // code[start] is "{"; returns the index after the matching "}".
    let depth = 0;
    let j = start;
    while (j < code.length) {
      const c = code[j];
      if (c === "{") depth++;
      else if (c === "}") {
        depth--;
        if (depth === 0) return j + 1;
      } else if (startsTag(code, j)) {
        j = parseElement(j);
        continue;
      }
      j++;
    }
    return j;
  }

  function parseChildren(start: number): number {
    let j = start;
    while (j < code.length) {
      let k = j;
      while (k < code.length && code[k] !== "<" && code[k] !== "{") k++;
      const text = code.slice(j, k);
      if (/[A-Za-z]/.test(text)) found.push({ index: j, text: text.trim() });
      if (k >= code.length) return k;
      if (code[k] === "{") {
        j = skipExpression(k);
      } else if (code[k + 1] === "/") {
        const end = code.indexOf(">", k);
        return end === -1 ? code.length : end + 1;
      } else if (startsTag(code, k)) {
        j = parseElement(k);
      } else {
        j = k + 1;
      }
    }
    return j;
  }

  function parseElement(start: number): number {
    // Walk the opening tag to its ">" outside braces.
    let j = start + 1;
    while (j < code.length) {
      const c = code[j];
      if (c === "{") {
        j = skipExpression(j);
        continue;
      }
      if (c === ">") break;
      j++;
    }
    if (j >= code.length) return code.length;
    const selfClosing = code[j - 1] === "/";
    return selfClosing ? j + 1 : parseChildren(j + 1);
  }

  while (i < code.length) {
    if (startsTag(code, i)) i = parseElement(i);
    else i++;
  }
  return found;
}

/** Whole-word test on stripped code, not matching a property access such as obj.name. */
function hasBareWord(code: string, word: string): boolean {
  return new RegExp(`(?<![.\\w$])${word}(?![\\w$])`).test(code);
}

/** Whole-word test on stripped code, also matching a property access. */
function hasWord(code: string, word: string): boolean {
  return new RegExp(`(?<![\\w$])${word}(?![\\w$])`).test(code);
}

function hasViaGlobal(code: string, word: string): boolean {
  return new RegExp(`\\b(?:globalThis|self|global)\\s*\\??\\.\\s*${word}(?![\\w$])`).test(code);
}

const ALLOWED_PAINT = /^(currentColor|none|inherit|url\(.*\)|var\(.*\))$/;
const SKELETON_VALUE_SPEC = /^skeleton(\/react)?$/;

interface ValueImport {
  spec: string;
  names: string[];
}

/** Value imports and export-from forms. Type-only imports and entries are skipped. */
function valueImports({ code, strings }: Stripped): ValueImport[] {
  const out: ValueImport[] = [];
  const str = (n: string | undefined): string => strings[Number(n)] ?? "";
  for (const m of code.matchAll(/\b(?:import|export)\s+([^;"(]*?)\s*from\s*"§(\d+)"/g)) {
    const clause = m[1] ?? "";
    if (/^type[\s{*]/.test(clause)) continue;
    const names: string[] = [];
    const braces = clause.match(/\{([^}]*)\}/);
    const outside = clause.replace(/\{[^}]*\}/, "");
    if (/\*/.test(outside)) names.push("*");
    else if (/[\w$]/.test(outside)) names.push("default");
    if (braces) {
      for (const raw of (braces[1] ?? "").split(",")) {
        const entry = raw.trim();
        if (entry === "" || /^type\s/.test(entry)) continue;
        names.push((entry.split(/\s+as\s+/)[0] ?? entry).trim());
      }
    }
    out.push({ spec: str(m[2]), names });
  }
  for (const re of [/\bimport\s*"§(\d+)"/g, /\bimport\s*\(\s*"§(\d+)"/g, /\brequire\s*\(\s*"§(\d+)"/g]) {
    for (const m of code.matchAll(re)) out.push({ spec: str(m[1]), names: [str(m[1])] });
  }
  return out;
}

/**
 * Scans one Physics App file. `path` is repo-relative. `browserFilePath` is the
 * one file that may use window, document and location.
 */
export function scanAppSource(path: string, text: string, browserFilePath: string): string[] {
  const file = normPath(path);
  const at = file.indexOf(APP_ROOT);
  const rel = at === -1 ? file : file.slice(at + APP_ROOT.length);
  const inSrc = rel.startsWith("src/");
  const inProblems = rel.startsWith("problems/");
  const isCode = /\.tsx?$/.test(file);
  const isTsx = /\.tsx$/.test(file);
  const isBrowserFile = file === normPath(browserFilePath);
  const found: string[] = [];
  const add = (name: string): void => {
    found.push(`${file}: ${name}`);
  };
  const addAt = (stripped: Stripped, index: number, name: string): void => {
    found.push(`${file}:${lineAt(stripped, index)}: ${name}`);
  };

  if (text.includes("\u2126")) add("U+2126");

  if (!isCode) {
    if (/https?:\/\//.test(text)) add("http");
    return [...new Set(found)];
  }

  const stripped = strip(text);
  const { code, strings } = stripped;

  // Imports that leave the App folder or name skeleton/src.
  for (const spec of specifiers(stripped)) {
    let leaves = spec.startsWith("/");
    if (spec.startsWith("./") || spec.startsWith("../")) {
      const joined = posix.normalize(posix.join(posix.dirname(file), spec));
      leaves = !joined.startsWith(APP_ROOT);
    }
    if (leaves || /(^|\/)skeleton\/src(\/|$)/.test(spec)) add(spec);
  }

  if (strings.some((s) => /https?:\/\//.test(s))) add("http");

  if (!inSrc && !inProblems) return [...new Set(found)];

  // Network and storage names.
  const globalNames = [...FORBIDDEN_GLOBALS.filter((g) => g !== "window" && g !== "document")];
  for (const g of [...globalNames, "sendBeacon", "indexedDB", "serviceWorker"]) {
    if (hasBareWord(code, g) || hasViaGlobal(code, g)) add(g);
  }
  if (/\bdocument\s*\.\s*cookie\b/.test(code)) add("document.cookie");

  if (!inSrc) return [...new Set(found)];

  if (!isBrowserFile) {
    for (const g of ["window", "document", "location"]) {
      if (hasBareWord(code, g) || hasViaGlobal(code, g)) add(g);
    }
  }
  if (/\blocation\s*\.\s*hash\s*=(?!=)/.test(code)) add("location.hash =");
  if (hasBareWord(code, "history") || hasViaGlobal(code, "history")) add("history");

  if (/(?<![\w$])style\s*=(?!=)/.test(code) || /\.style\b/.test(code)) add("style");

  if (isTsx) {
    for (const m of code.matchAll(/(?<![\w$.])(?<!\bconst\s)(?<!\blet\s)(?<!\bvar\s)(aria-label|title|alt|placeholder)\s*=\s*"§(\d+)"/g)) {
      const value = strings[Number(m[2])] ?? "";
      if (!value.startsWith("physics.")) addAt(stripped, m.index ?? 0, `${m[1]}="${value}"`);
    }
    for (const m of code.matchAll(/(?<![\w$.-])(fill|stroke)\s*=\s*"§(\d+)"/g)) {
      const value = strings[Number(m[2])] ?? "";
      if (!ALLOWED_PAINT.test(value)) addAt(stripped, m.index ?? 0, `${m[1]}="${value}"`);
    }
    for (const t of jsxTexts(code)) addAt(stripped, t.index, t.text);
    for (const w of ["onKeyDown", "onKeyUp", "onKeyPress", "autoFocus"]) {
      if (hasWord(code, w)) add(w);
    }
  }

  for (const hit of scanBannedCalls(file, text)) found.push(hit);

  if (/(?<![\w$.])JSX\./.test(code)) add("JSX.Element");

  if (/(?<![\w$.])Audio\s*\(/.test(code)) add("Audio(");
  if (/<audio\b/.test(code)) add("<audio");
  if (/\w*AudioContext\b/.test(code)) add("AudioContext");

  if (rel.startsWith("src/circuit/")) {
    for (const imp of valueImports(stripped)) {
      if (!SKELETON_VALUE_SPEC.test(imp.spec)) continue;
      for (const n of imp.names) add(n);
    }
  }

  if (rel.startsWith("src/practise/")) {
    for (const w of ["feedback", "hintLevel"]) if (hasWord(code, w)) add(w);
  }

  if (rel.startsWith("src/physics/")) {
    for (const spec of specifiers(stripped)) {
      if (/^(skeleton|react|react-dom)(\/|$)/.test(spec)) add(spec);
    }
    if (hasWord(code, "toFixed")) add("toFixed");
    for (const f of ["round", "floor", "ceil"]) {
      if (new RegExp(`\\bMath\\s*\\.\\s*${f}\\b`).test(code)) add(`Math.${f}`);
    }
  }

  return [...new Set(found)];
}
