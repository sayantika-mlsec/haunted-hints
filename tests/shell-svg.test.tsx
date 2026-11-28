// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
// Parser used: the jsdom DOMParser (XML mode), same check as theme-ghost-svg.test.tsx.
// It is strict, so malformed input produces a <parsererror> element.
function xmlError(xml: string): string | null {
  const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
  const err = doc.getElementsByTagName("parsererror")[0];
  return err === undefined ? null : (err.textContent ?? "error");
}
const css = readFileSync("skeleton/shell.css", "utf8");
const PREFIX = "data:image/svg+xml,";
interface Found {
  label: string; // selector, plus the custom property when the image is stored in one
  url: string;
}
// Walks the file once. Tracks the current rule selector, and finds every
// url("data:image/svg+xml,...") together with the declaration name that holds it.
function findImages(): Found[] {
  const out: Found[] = [];
  const re = /([^{}]+)\{|([\w-]+)\s*:\s*url\("(data:image\/svg\+xml,[^"]*)"\)|\}/g;
  const stack: string[] = [];
  for (let m = re.exec(css); m !== null; m = re.exec(css)) {
    if (m[1] !== undefined) {
      stack.push(m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim().replace(/\s+/g, " "));
    } else if (m[3] !== undefined) {
      out.push({ label: `${stack.join(" > ")} { ${m[2] ?? ""} }`, url: m[3] });
    } else {
      stack.pop();
    }
  }
  return out;
}
const images = findImages();
describe("Shell data images are well-formed XML", () => {
  test("the checker rejects broken input", () => {
    expect(xmlError("<svg xmlns='http://www.w3.org/2000/svg'><g></svg>")).not.toBeNull();
    expect(xmlError("<svg xmlns='http://www.w3.org/2000/svg'><g/></svg>")).toBeNull();
  });
  test("every expected image is found", () => {
    const labels = images.map((i) => i.label);
    const expected = [
      ".hh-physics-spider",
      "--hh-scene-tree-left",
      "--hh-scene-tree-second",
      "--hh-scene-stone-arched }",
      "--hh-scene-stone-cross }",
      "--hh-scene-stone-rounded }",
      "--hh-scene-stone-spire }",
      "--hh-scene-stone-jagged }",
      "--hh-scene-stone-arched-b }",
      "--hh-scene-stone-trade-arched }",
      "--hh-scene-stone-trade-cross }",
      "--hh-scene-stone-trade-jagged }",
      "--hh-scene-stone-trade-rounded }",
      "--hh-scene-stone-trade-spire }",
      "--hh-scene-stone-trade-arched-b }",
      "--hh-scene-fence",
      "--hh-scene-pumpkin",
      "--hh-scene-hill-far",
      "--hh-scene-hill-near",
      "--hh-scene-ground",
      "--hh-scene-mist-2",
      ".hh-scene--house::before",
    ];
    for (const e of expected) {
      expect(
        labels.some((l) => l.includes(e)),
        `missing image: ${e}`,
      ).toBe(true);
    }
    expect(images.length).toBeGreaterThanOrEqual(expected.length);
  });
  test("every image parses as XML", () => {
    const failures: string[] = [];
    for (const { label, url } of images) {
      expect(url.startsWith(PREFIX)).toBe(true);
      let svg: string;
      try {
        svg = decodeURIComponent(url.slice(PREFIX.length));
      } catch (e) {
        failures.push(`${label}: cannot decode: ${String(e)}`);
        continue;
      }
      const err = xmlError(svg);
      if (err !== null) failures.push(`${label}: ${err.replace(/\s+/g, " ").trim()}`);
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
});
