// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Parser used: the jsdom DOMParser (XML mode). It is strict, so malformed input
// produces a <parsererror> element. The "rejects broken text" test below proves it.
function xmlError(xml: string): string | null {
  const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
  const err = doc.getElementsByTagName("parsererror")[0];
  return err === undefined ? null : (err.textContent ?? "error");
}

const css = readFileSync("skeleton/theme.css", "utf8");

// Finds the data:image/svg+xml URL inside the background-image of each rule.
function ghostUrls(): string[] {
  const urls: string[] = [];
  for (const n of [1, 2, 3]) {
    const re = new RegExp(`\\.hh-ghost--${n}\\s*\\{[^}]*?url\\("(data:image/svg\\+xml,[^"]*)"\\)`);
    const m = re.exec(css);
    if (m?.[1] !== undefined) urls.push(m[1]);
  }
  return urls;
}

describe("Ghost data images are well-formed XML", () => {
  test("the checker rejects a missing space between attributes", () => {
    const broken =
      "<svg xmlns='http://www.w3.org/2000/svg'><path d='M0 0' fill='#e8b04a'fill-opacity='0.33'/></svg>";
    const good =
      "<svg xmlns='http://www.w3.org/2000/svg'><path d='M0 0' fill='#e8b04a' fill-opacity='0.33'/></svg>";
    expect(xmlError(broken)).not.toBeNull();
    expect(xmlError(good)).toBeNull();
  });

  test("the checker rejects an unbalanced tag", () => {
    expect(xmlError("<svg xmlns='http://www.w3.org/2000/svg'><g></svg>")).not.toBeNull();
  });

  test("exactly three Ghost images are found", () => {
    expect(ghostUrls()).toHaveLength(3);
  });

  test.each([1, 2, 3])("hh-ghost--%i image parses as XML", (n) => {
    const url = ghostUrls()[n - 1] ?? "";
    const svg = decodeURIComponent(url.slice("data:image/svg+xml,".length));
    expect(xmlError(svg)).toBeNull();
  });
});
