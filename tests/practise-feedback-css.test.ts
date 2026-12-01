import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";
// The CSS text is read, because jsdom has no layout.
const shared = cssBlocks(readTextFile("../skeleton/src/ui/ui.css", import.meta.url));
const physicsText = readTextFile("../apps/physics/src/physics.css", import.meta.url);
const tradeText = readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const physics = cssBlocks(physicsText);
function declarations(blocks: ReturnType<typeof cssBlocks>, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.media === null && x.selector === selector)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}
const NOTE = ".hh-feedback__message";
describe("hint box layout", () => {
  test("the word Hint is hidden in the current and the earlier hint boxes, and kept in the markup", () => {
    const joined = shared.find((b) => b.selector.includes(".hh-feedback__hint .hh-feedback__label"));
    expect(joined?.selector).toContain(".hh-feedback__earlier-hint .hh-feedback__earlier-label");
    expect(new Map(declarationsOf(joined?.body ?? "")).get("display")).toBe("none");
    const parts = readTextFile("../skeleton/src/ui/practise-parts.tsx", import.meta.url);
    expect(parts).toContain('className="hh-feedback__label">{t("ui.feedback.hint-label")}');
    expect(parts).toContain('className="hh-feedback__earlier-label">{t("ui.feedback.hint-label")}');
  });
  test("the level is bold and inline beside the lantern, with the hint text on the line below", () => {
    const level = shared.find((b) => b.selector.includes(".hh-feedback__hint .hh-feedback__level"));
    const levelDecl = new Map(declarationsOf(level?.body ?? ""));
    expect(level?.selector).toContain(".hh-feedback__earlier-hint .hh-feedback__earlier-level");
    expect(levelDecl.get("font-weight")).toBe("bold");
    expect(levelDecl.get("display")).toBe("inline");
    const text = shared.find((b) => b.selector.includes(".hh-feedback__hint .hh-feedback__text"));
    expect(new Map(declarationsOf(text?.body ?? "")).get("display")).toBe("block");
  });
  test("Physics earlier hint text takes the full row, so it starts below the lantern and level", () => {
    expect(declarations(physics, ".hh-physics-practise .hh-feedback__earlier-hint .hh-feedback__earlier-text").get("flex")).toBe("1 1 100%");
  });
  test("Physics current hint still hides the label and level and keeps its heading", () => {
    const b = physics.find((x) => x.selector.includes(".hh-feedback__hint .hh-feedback__label") && x.selector.includes(".hh-feedback__hint .hh-feedback__level"));
    expect(new Map(declarationsOf(b?.body ?? "")).get("display")).toBe("none");
  });
});
describe("Note box style", () => {
  const box = declarations(shared, NOTE);
  const label = declarations(shared, `${NOTE} .hh-feedback__label`);
  const mark = declarations(shared, `${NOTE} .hh-feedback__label::before`);
  const text = declarations(shared, `${NOTE} .hh-feedback__text`);
  test("a thick solid bar on the start side in the orange accent, thicker than the part bar", () => {
    // Part bar: 2 x 2px = 4px. Note bar: 4 x 2px = 8px.
    expect(box.get("border-inline-start")).toBe("calc(var(--hh-border-width) * 4) solid var(--hh-color-primary)");
    expect(declarations(shared, ".hh-feedback__part").get("border-left")).toBe("calc(var(--hh-border-width) * 2) solid var(--hh-color-border)");
    expect(box.get("font-weight")).toBe("normal");
  });
  test("Physics keeps the bar and its start padding over its own full border", () => {
    const d = declarations(physics, ".hh-physics-practise .hh-feedback__message");
    expect(d.get("border-inline-start")).toBe("calc(var(--hh-border-width) * 4) solid var(--hh-color-primary)");
    expect(d.get("padding-inline-start")).toBe("calc(var(--hh-space-unit) * 1.5)");
  });
  test("the label is on its own line, larger, bold, orange", () => {
    expect(label.get("display")).toBe("block");
    expect(label.get("font-size")).toBe("1.125rem");
    expect(label.get("font-weight")).toBe("bold");
    expect(label.get("color")).toBe("var(--hh-color-primary)");
  });
  test("a decorative '!' mark: plain fallback first, then empty alternative text", () => {
    const raw = shared.find((b) => b.selector === `${NOTE} .hh-feedback__label::before`)?.body ?? "";
    const contents = raw.split(";").map((s) => s.trim()).filter((s) => s.startsWith("content"));
    expect(contents).toEqual(['content: "!"', 'content: "!" / ""']);
    expect(mark.get("color") ?? "inherit").toBe("inherit");
    expect(mark.get("border")).toBe("var(--hh-border-width) solid var(--hh-color-primary)");
  });
  test("the message text is on the line below, normal weight, normal text colour", () => {
    expect(text.get("display")).toBe("block");
    expect(text.get("font-weight")).toBe("normal");
    expect(text.get("color")).toBe("var(--hh-color-text)");
  });
  test("it is not a button, and the other boxes keep a dashed or different line style", () => {
    for (const [p, v] of [...box, ...label, ...mark, ...text]) {
      expect(p).not.toBe("cursor");
      expect(v).not.toContain("--hh-color-on-primary");
      expect(p).not.toBe("background");
      expect(p).not.toBe("box-shadow");
    }
    expect(box.get("border-inline-start")).toContain("solid");
    expect(declarations(shared, ".hh-feedback__misconception").get("border-left-style")).toBe("dashed");
    expect(declarations(physics, ".hh-physics-practise .hh-feedback__hint").get("border")).toContain("dashed");
  });
  test("no letter-spacing and no new hex value in the note rules", () => {
    for (const b of shared.filter((x) => x.selector.includes(NOTE))) {
      expect(b.body).not.toContain("letter-spacing");
      expect(b.body).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
    const p = physics.find((x) => x.media === null && x.selector === ".hh-physics-practise .hh-feedback__message" && x.body.includes("border-inline-start"));
    expect(p?.body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|letter-spacing/);
  });
});
// WCAG relative luminance of an sRGB hex colour.
function luminance(hex: string): number {
  const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = n.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function token(css: string, name: string): string {
  const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (m === null) throw new Error(`token ${name} not found`);
  return m[1] as string;
}
describe("Note label contrast", () => {
  // Hand-worked for #ff9a3c on #120e1c: orange L = 0.2126 + 0.7152 x 0.3231 + 0.0722 x 0.0452 = 0.4470,
  // background L = 0.00129 + 0.00315 + 0.00084 = 0.00528, ratio = (0.4470 + 0.05) / (0.00528 + 0.05) = 8.99.
  test("the orange on the note background is at least 4.5 to 1 in each app", () => {
    for (const [app, css] of [["physics", physicsText], ["trade checker", tradeText]] as const) {
      const orange = luminance(token(css, "--hh-color-primary"));
      const ground = luminance(token(css, "--hh-color-background"));
      const ratio = (orange + 0.05) / (ground + 0.05);
      expect(ratio, app).toBeGreaterThanOrEqual(4.5);
      expect(ratio, app).toBeCloseTo(8.99, 1);
    }
  });
});
