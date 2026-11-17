import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Helpers for text checks on CSS files. jsdom has no layout, so the CSS text is read.

export interface CssBlock {
  selector: string;
  body: string;
  // The media query text when the block sits inside an @media rule, otherwise null.
  media: string | null;
}

/** Reads a text file at `relativeUrl`, resolved against `base` (pass import.meta.url). */
export function readTextFile(relativeUrl: string, base: string): string {
  return readFileSync(fileURLToPath(new URL(relativeUrl, base)), "utf8");
}

function parseBlocks(css: string, media: string | null): CssBlock[] {
  const out: CssBlock[] = [];
  let depth = 0;
  let selectorStart = 0;
  let bodyStart = 0;
  let selector = "";
  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    if (ch === "{") {
      if (depth === 0) {
        selector = css.slice(selectorStart, i).trim();
        bodyStart = i + 1;
      }
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        const body = css.slice(bodyStart, i);
        if (selector.startsWith("@media")) {
          out.push(...parseBlocks(body, selector.slice("@media".length).trim()));
        } else {
          out.push({ selector, body, media });
        }
        selectorStart = i + 1;
      }
    }
  }
  return out;
}

/** Splits CSS text into blocks. Comments are removed. @media blocks are flattened. */
export function cssBlocks(css: string): CssBlock[] {
  return parseBlocks(css.replace(/\/\*[\s\S]*?\*\//g, ""), null);
}

/** Splits a block body into [property, value] pairs, split at the first colon. */
export function declarationsOf(body: string): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const part of body.split(";")) {
    const colon = part.indexOf(":");
    if (colon < 0) continue;
    out.push([part.slice(0, colon).trim(), part.slice(colon + 1).trim()]);
  }
  return out;
}

function channel(byte: number): number {
  const s = byte / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (m === null) throw new Error("not a six-digit hex colour: " + hex);
  return (
    0.2126 * channel(parseInt(m[1], 16)) +
    0.7152 * channel(parseInt(m[2], 16)) +
    0.0722 * channel(parseInt(m[3], 16))
  );
}

/**
 * WCAG contrast ratio: (lighter + 0.05) ÷ (darker + 0.05).
 * Black on white is (1 + 0.05) ÷ (0 + 0.05) = 21.
 */
export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const a = luminance(foregroundHex);
  const b = luminance(backgroundHex);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
