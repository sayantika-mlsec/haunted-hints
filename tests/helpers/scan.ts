import { readdirSync } from "node:fs";
import { posix } from "node:path";

// ---------------------------------------------------------------------------
// Static source scans for skeleton source text. Not a test file, so Vitest
// does not run it. Each scan reports "<path>: <name>" per offence.
// ---------------------------------------------------------------------------

export type Zone = "hooks" | "ui" | "core";

export const FORBIDDEN_GLOBALS = [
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

export interface Stripped {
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
export function strip(text: string): Stripped {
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
export function specifiers({ code, strings }: Stripped): string[] {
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

const normPath = (p: string): string => p.replace(/\\/g, "/");

/** hooks for skeleton/src/react.ts, ui for skeleton/src/ui/, else core. */
export function zoneOf(file: string): Zone {
  const f = normPath(file);
  if (f.endsWith("skeleton/src/react.ts")) return "hooks";
  if (f.includes("skeleton/src/ui/")) return "ui";
  return "core";
}

/** Resolves a relative specifier against the file. Null for packages. */
export function resolveSpecifier(file: string, spec: string): string | null {
  if (!spec.startsWith("./") && !spec.startsWith("../")) return null;
  const joined = posix.normalize(posix.join(posix.dirname(normPath(file)), spec));
  return joined.replace(/\.tsx?$/, "");
}

interface UiImport {
  spec: string;
  /** Names imported by value. Empty for a bare, dynamic or require form. */
  names: string[];
  /** True when the form has no name list (bare, dynamic, require). */
  bare: boolean;
}

/** Names bound by an import clause, skipping type-only entries. */
function clauseNames(clause: string): string[] {
  const names: string[] = [];
  const braces = clause.match(/\{([^}]*)\}/);
  const outside = clause.replace(/\{[^}]*\}/, "");
  if (/\*/.test(outside)) names.push("*");
  else if (/[\w$]/.test(outside)) names.push("default");
  if (braces) {
    for (const raw of (braces[1] ?? "").split(",")) {
      const entry = raw.trim();
      if (entry === "" || /^type\s/.test(entry)) continue;
      names.push(entry.split(/\s+as\s+/)[0]!.trim());
    }
  }
  return names;
}

function uiImports({ code, strings }: Stripped): UiImport[] {
  const out: UiImport[] = [];
  const str = (n: string): string => strings[Number(n)] ?? "";
  for (const m of code.matchAll(/\bimport\s+([^;"(]*?)\s*from\s*"§(\d+)"/g)) {
    const clause = m[1] ?? "";
    if (/^type[\s{*]/.test(clause)) continue;
    out.push({ spec: str(m[2]!), names: clauseNames(clause), bare: false });
  }
  for (const m of code.matchAll(/\bexport\s+(type\s+)?(\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})\s*from\s*"§(\d+)"/g)) {
    if (m[1]) continue;
    out.push({ spec: str(m[3]!), names: clauseNames(m[2] ?? ""), bare: false });
  }
  for (const re of [/\bimport\s*"§(\d+)"/g, /\bimport\s*\(\s*"§(\d+)"/g, /\brequire\s*\(\s*"§(\d+)"/g]) {
    for (const m of code.matchAll(re)) out.push({ spec: str(m[1]!), names: [], bare: true });
  }
  return out;
}

const UI_DIR = "skeleton/src/ui";

export function scanSource(path: string, text: string): string[] {
  const file = normPath(path);
  const zone = zoneOf(file);
  const stripped = strip(text);
  const names = new Set<string>();

  for (const spec of specifiers(stripped)) {
    if (/(^|\/)apps(\/|$)/.test(spec)) names.add(spec);
    if (zone !== "core") continue;
    if (/^react(-dom)?(\/|$)/.test(spec)) names.add(spec);
    const resolved = resolveSpecifier(file, spec);
    if (resolved === null) continue;
    if (resolved === "skeleton/src/react") names.add("react.ts");
    else if (resolved === UI_DIR) names.add("ui");
    else if (resolved.startsWith(`${UI_DIR}/`)) names.add(`ui/${resolved.slice(UI_DIR.length + 1)}`);
  }

  for (const g of FORBIDDEN_GLOBALS) {
    // Word boundary, and not a property access such as obj.window.
    const bare = new RegExp(`(?<![.\\w$])${g}(?![\\w$])`);
    if (bare.test(stripped.code)) names.add(g);
    // Explicit global-object access, such as globalThis.fetch.
    const viaGlobal = new RegExp(`\\b(?:globalThis|self|global)\\s*\\??\\.\\s*${g}(?![\\w$])`);
    if (viaGlobal.test(stripped.code)) names.add(g);
  }

  if (zone === "ui") {
    for (const imp of uiImports(stripped)) {
      const resolved = resolveSpecifier(file, imp.spec);
      if (resolved === null) continue;
      if (resolved === UI_DIR || resolved.startsWith(`${UI_DIR}/`)) continue;
      if (resolved === "skeleton/src/react") continue;
      if (imp.bare) names.add(imp.spec);
      else for (const n of imp.names) if (n !== "displayNumber") names.add(n);
    }
  }

  return [...names].map((n) => `${file}: ${n}`);
}

const BANNED_WORDS = ["parseFloat", "parseInt", "isNaN", "isFinite", "toFixed", "toPrecision", "toLocaleString"];

/** Number-formatting and rounding calls that UI files must not use. */
export function scanBannedCalls(path: string, text: string): string[] {
  const file = normPath(path);
  const { code } = strip(text);
  const found: string[] = [];
  for (const w of BANNED_WORDS) {
    if (new RegExp(`(?<![\\w$])${w}(?![\\w$])`).test(code)) found.push(w);
  }
  if (/(?<![\w$.])Number\s*\(/.test(code)) found.push("Number(");
  if (/\bIntl\s*\.\s*NumberFormat\b/.test(code)) found.push("Intl.NumberFormat");
  for (const f of ["round", "floor", "ceil"]) {
    if (new RegExp(`\\bMath\\s*\\.\\s*${f}\\b`).test(code)) found.push(`Math.${f}`);
  }
  return found.map((n) => `${file}: ${n}`);
}

const FORBIDDEN_TERMS = /bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm/gi;

/** Forbidden terms in raw text, line by line. Reports "<path>:<line>: <term>". */
export function scanForbiddenTerms(path: string, text: string): string[] {
  const file = normPath(path);
  const found: string[] = [];
  text.split(/\r?\n/).forEach((line, index) => {
    const seen = new Set<string>();
    for (const m of line.matchAll(FORBIDDEN_TERMS)) seen.add(m[0].toLowerCase());
    for (const term of seen) found.push(`${file}:${index + 1}: ${term}`);
  });
  return found;
}

/** Strings in the text that look like UI catalogue keys. */
export function uiKeyLiterals(text: string): string[] {
  return strip(text).strings.filter((s) => /^ui\.[a-z0-9.-]+$/.test(s));
}

/** Every .ts and .tsx file under dir, as posix paths relative to dir. */
export function walkFiles(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[])
    .map((f) => normPath(String(f)))
    .filter((f) => /\.tsx?$/.test(f))
    .sort();
}
