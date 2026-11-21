import { FORBIDDEN_GLOBALS, resolveSpecifier, specifiers, strip } from "./scan";
import type { Stripped } from "./scan";

// ---------------------------------------------------------------------------
// Static source scan for the Trade_UI (apps/trade-checker/ui). Not a test
// file, so Vitest does not run it. It follows the rules of app-scan.ts, which
// is for the Physics App and names apps/physics. Paths are repo-relative, such
// as "apps/trade-checker/ui/trade-app.tsx".
// Each offence is reported as "<path>: <name>" or "<path>:<line>: <name>".
// ---------------------------------------------------------------------------

const APP_ROOT = "apps/trade-checker/";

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
const COLOUR_VALUE = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|hsl)a?\(.*\))$/i;

/** Network and storage names. The DOM globals window and document stay allowed in the UI. */
const NETWORK_AND_STORAGE = [
  ...FORBIDDEN_GLOBALS.filter((g) => g !== "window" && g !== "document" && g !== "navigator"),
  "sendBeacon",
  "indexedDB",
];

const BANNED_WORDS = ["toFixed", "toPrecision", "toLocaleString", "parseFloat", "parseInt"];

/** Scans one Trade_UI file. `path` is repo-relative. Non-code files are not scanned. */
export function scanTradeUiSource(path: string, text: string): string[] {
  const file = normPath(path);
  const isTsx = /\.tsx$/.test(file);
  const found: string[] = [];
  const add = (name: string): void => {
    found.push(`${file}: ${name}`);
  };

  if (!/\.tsx?$/.test(file)) return found;

  const stripped = strip(text);
  const { code, strings } = stripped;
  const addAt = (index: number, name: string): void => {
    found.push(`${file}:${lineAt(stripped, index)}: ${name}`);
  };

  if (/TODO/.test(text)) add("TODO");

  // Imports of skeleton/src, or of a file outside the App folder by path.
  for (const spec of specifiers(stripped)) {
    let leaves = spec.startsWith("/");
    const resolved = resolveSpecifier(file, spec);
    if (resolved !== null) leaves = !resolved.startsWith(APP_ROOT);
    if (leaves || /(^|\/)skeleton\/src(\/|$)/.test(spec)) add(spec);
  }

  for (const g of NETWORK_AND_STORAGE) {
    if (hasBareWord(code, g) || hasViaGlobal(code, g)) add(g);
  }
  if (/\bdocument\s*\.\s*cookie\b/.test(code)) add("document.cookie");

  if (/(?<![\w$])style\s*=(?!=)/.test(code) || /\.\s*style\b/.test(code)) add("style");

  for (const w of BANNED_WORDS) {
    if (hasWord(code, w)) add(w);
  }
  if (/\bIntl\s*\.\s*NumberFormat\b/.test(code)) add("Intl.NumberFormat");
  const rounding = ["round", "floor", "ceil"].filter((f) => new RegExp(`(?<![\\w$.])Math\\s*\\.\\s*${f}\\b`).test(code));
  for (const f of rounding) add(`Math.${f}`);
  if (/(?<![\w$.])Math\s*\.\s*(?!round\b|floor\b|ceil\b)/.test(code)) add("Math.");

  // A tabindex above 0, as a number or as a string.
  for (const m of code.matchAll(/(?<![\w$])tabindex\s*[=:]\s*(?:\{\s*(\d+)\s*\}|"§(\d+)")/gi)) {
    const value = m[1] ?? strings[Number(m[2])] ?? "";
    if (/^\s*\d+\s*$/.test(value) && Number(value) > 0) addAt(m.index ?? 0, `tabindex=${value.trim()}`);
  }

  // An inline colour: a paint attribute that is not a keyword, or a colour value.
  for (const m of code.matchAll(/(?<![\w$.-])(fill|stroke|color|stopColor|floodColor|lightingColor)\s*=\s*"§(\d+)"/g)) {
    const value = strings[Number(m[2])] ?? "";
    if (!ALLOWED_PAINT.test(value)) addAt(m.index ?? 0, `${m[1]}="${value}"`);
  }
  for (const s of strings) {
    if (COLOUR_VALUE.test(s.trim())) add(`colour ${s.trim()}`);
  }

  if (isTsx) {
    for (const m of code.matchAll(/(?<![\w$.-])(?<!\bconst\s)(?<!\blet\s)(?<!\bvar\s)(aria-label|title|alt|placeholder)\s*=\s*"§(\d+)"/g)) {
      addAt(m.index ?? 0, `${m[1]}="${strings[Number(m[2])] ?? ""}"`);
    }
    for (const t of jsxTexts(code)) addAt(t.index, t.text);
  }

  return [...new Set(found)];
}
