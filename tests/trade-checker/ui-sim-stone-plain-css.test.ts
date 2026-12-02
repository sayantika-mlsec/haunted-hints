import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 202: the Simulate stone image is a plain grey stone. It has no side cracks, no green moss, no green glow
// and no engraved RIP. It keeps the gradient, the outline, the mist line and the soil base.
// Hand-worked centre: the stone path runs from y 3 to y 35 of 38, so its centre is (3 + 35) / 2 = 19 = 38 / 2, the middle of
// the 4.75rem (76px) element. With padding 0 above and below and flex centring, the number is centred at 38px.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);
function sprite(name: string): string {
  const match = new RegExp("--" + name + ':\\s*url\\("data:image/svg\\+xml,([^"]*)"\\)').exec(css);
  if (match === null) throw new Error("custom property not found: " + name);
  return decodeURIComponent(match[1] ?? "");
}
function decls(selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.media !== null || block.selector.replace(/\s+/g, " ") !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}
describe("Simulate stone image (Requirement 202)", () => {
  const sim = sprite("trade-stone-sprite-sim");
  it("has no crack path, no moss, no glow and no RIP group", () => {
    expect(sim).not.toContain("M5 18L8 22L5 26");
    expect(sim).not.toContain("#3f6b3a");
    expect(sim).not.toContain("#7ee0b5");
    expect(sim).not.toMatch(/<g[ >]/);
    expect(sim).not.toContain("#8b8e94");
  });
  it("keeps the stone path, the outline, the mist line, the soil base and the viewBox", () => {
    expect(sim).toContain("viewBox='0 0 30 38'");
    expect(sim).toContain("<path d='M3 35V16C3 8.7 8.4 3 15 3C21.6 3 27 8.7 27 16V35Z' fill='url(#g)' stroke='#2a2c30' stroke-width='2.5'/>");
    expect(sim).toContain("stop-color='#6e7176'");
    expect(sim).toContain("stop-color='#43464b'");
    expect(sim).toContain("<ellipse cx='15' cy='33' rx='11' ry='2'");
    expect(sim).toContain("<rect x='0' y='35' width='30' height='3' fill='#1a1612'/>");
  });
  it("outlines a clean arch: straight sides, two mirrored curves, no notch, chip or step", () => {
    // Hand-worked: the left side is x 3 and the right side x 27, so the axis is (3 + 27) / 2 = 15. The curves run from (3, 16) to the
    // top (15, 3) and on to (27, 16): the control points 8.7 and 21.6 mirror about 15 (15 - 8.4 = 6.6 = 21.6 - 15).
    const outline = /<path d=.([^']*). fill=.url\(#g\)/.exec(sim)?.[1] ?? "";
    expect(outline).toBe("M3 35V16C3 8.7 8.4 3 15 3C21.6 3 27 8.7 27 16V35Z");
    expect(outline).not.toContain("L");
    expect(outline).not.toContain("L20 3.5");
    expect(outline.match(/[MLHVCZ]/g)).toEqual(["M", "V", "C", "C", "V", "Z"]);
  });
  it("is shapes only: no text, link, external URL, script or animation", () => {
    expect(sim).not.toMatch(/<text|<tspan|<script|<animate|<set\b|<image|<use|<style|font|href/i);
    expect(sim.replace("http://www.w3.org/2000/svg", "")).not.toMatch(/https?:|\/\//);
  });
  it("leaves the card sprite as it was, with its cracks, moss, glow and RIP", () => {
    const card = sprite("trade-stone-sprite-card");
    expect(card).toContain("viewBox='0 0 64 76'");
    expect(card).toContain("#7ee0b5");
    expect(card).toContain("#3f6b3a");
    expect(card).toContain("M10 24L14 31L11 38L15 46");
    expect(card.match(/<g[ >]/g)).toHaveLength(2);
  });
  it("keeps the size and centres the number with equal vertical padding", () => {
    const stone = decls(".trade-sim-stones .trade-tombstone");
    expect(stone.get("width")).toBe("3.75rem");
    expect(stone.get("height")).toBe("4.75rem");
    expect(stone.get("display")).toBe("flex");
    expect(stone.get("align-items")).toBe("center");
    expect(stone.get("justify-content")).toBe("center");
    expect(stone.get("padding")).toBe("0 0.25rem");
  });
});
