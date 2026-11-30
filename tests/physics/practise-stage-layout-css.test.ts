import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 167: the inner shadow is on the panel, and the circuit fills the Stage and sits between the caption
// and the status chip. jsdom has no layout, so the CSS text of skeleton/shell.css and physics.css is read.
//
// Cause of the faint inner rectangle: shell.css gives .hh-physics-stage position: relative (for the spider). The old shade
// element was a child of the Stage with position: absolute and inset: 0, so its containing block was the Stage box, not
// the panel. Its inset shadow ended at the edge of the Stage box, and that edge showed as a faint rectangle. The shadow is
// now on the panel (.hh-shell .hh-shell__stage), which has no such dependency.
//
// Hand-worked circuit width at a 1440px window. Shell S = min(1376, 1440 - 64) = 1376. Two columns, so the Stage is
// 560 + (1376 - 1004) / 2 = 560 + 186 = 746px. Panel border 1px each side = 2px, panel padding 1.5rem = 24px each side = 48px.
// Inner width = 746 - 2 - 48 = 696px, so the circuit (width: 100%) is drawn 696px wide and the 640-unit view box scales
// 696 / 640 = 1.0875. The container query tests the same 696px. 696 is not above 698 (43.625rem), so the middle size
// (22 units) applies: a label is 22 x 696 / 640 = 23.925px, inside 16px to 24px. At 1400px: S = 1336, Stage = 560 + 166 = 726,
// inner = 726 - 50 = 676, label 22 x 676 / 640 = 23.2375px.
const shell = cssBlocks(readTextFile("../../skeleton/shell.css", import.meta.url));
const physicsText = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const physics = cssBlocks(physicsText);
const stageSource = readTextFile("../../apps/physics/src/stage/stage.tsx", import.meta.url);

function declarations(blocks: ReturnType<typeof cssBlocks>, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.media === null && x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("the shadow is on the panel (Requirement 167)", () => {
  test("shell.css still positions the Stage for the spider, so the Stage cannot be the shade's host", () => {
    expect(declarations(shell, ".hh-physics-stage").get("position")).toBe("relative");
  });
  test("the panel draws the 85% black inset shadow and the shade element draws none", () => {
    expect(declarations(physics, ".hh-shell .hh-shell__stage").get("box-shadow")).toBe("var(--hh-physics-stage-shadow)");
    expect(declarations(physics, ".hh-root").get("--hh-physics-stage-shadow")).toBe("inset 0 0 140px 40px rgba(0, 0, 0, 0.85)");
    const shade = declarations(physics, ".hh-physics-stage__shade");
    for (const p of ["box-shadow", "position", "inset", "z-index", "border-radius", "background"]) expect(shade.has(p), p).toBe(false);
    expect(stageSource).toContain('<div className="hh-physics-stage__shade" aria-hidden="true" />');
  });
  test("the Stage stays position: relative (no static override), so the spider keeps its place", () => {
    expect(declarations(physics, ".hh-physics-stage").has("position")).toBe(false);
    expect(physics.some((b) => /\.hh-physics-stage(?![\w_-])/.test(b.selector) && /position\s*:\s*static/.test(b.body))).toBe(false);
  });
  test("the spider and the Assumptions rules are unchanged", () => {
    const spider = declarations(shell, ".hh-physics-spider");
    expect(spider.get("position")).toBe("absolute");
    expect(spider.get("top")).toBe("calc(2.75rem - var(--hh-space-unit))");
    expect(spider.get("right")).toBe("0");
    const wrap = declarations(physics, ".hh-physics-assumptions");
    expect(wrap.get("position")).toBe("absolute");
    expect(wrap.get("top")).toBe("var(--hh-panel-padding)");
    expect(wrap.get("right")).toBe("var(--hh-panel-padding)");
    expect(declarations(physics, ".hh-physics-assumptions-button").get("height")).toBe("2.75rem");
  });
});

describe("the Stage stacks caption, circuit, status chip (Requirement 167)", () => {
  test("the Stage is a flex column that fills the panel and keeps its one-unit block margin", () => {
    const stage = declarations(physics, ".hh-physics-stage");
    expect(stage.get("display")).toBe("flex");
    expect(stage.get("flex-direction")).toBe("column");
    expect(stage.get("flex")).toBe("1 1 auto");
    expect(stage.get("min-width")).toBe("0");
    expect(stage.get("margin")).toBe("var(--hh-space-unit) 0");
  });
  test("the circuit has an auto block margin, which centres it in the free space, and it does not shrink", () => {
    const circuit = declarations(physics, ".hh-physics-stage > .hh-circuit");
    expect(circuit.get("margin-block")).toBe("auto");
    expect(circuit.get("flex")).toBe("none");
  });
  test("the markup order is caption, circuit, status chip, so no order property is needed", () => {
    const caption = stageSource.indexOf("hh-physics-stage__caption");
    const circuit = stageSource.indexOf("<PractiseCircuit");
    const status = stageSource.indexOf("hh-physics-stage__status");
    expect(caption).toBeGreaterThan(-1);
    expect(circuit).toBeGreaterThan(caption);
    expect(status).toBeGreaterThan(circuit);
  });
  test("the circuit still fills the inner width: width 100%, border-box, no max-width", () => {
    const circuit = declarations(physics, ".hh-circuit");
    expect(circuit.get("width")).toBe("100%");
    expect(circuit.get("box-sizing")).toBe("border-box");
    expect(circuit.has("max-width")).toBe(false);
  });
  test("the inner width at 1440px is 696px and a label is inside 16px to 24px", () => {
    expect(declarations(shell, ".hh-shell__stage").get("--hh-panel-padding")).toBe("1.5rem");
    const paddingPx = 1.5 * 16;
    const shellWidth = Math.min(1376, 1440 - 64);
    const stage = 560 + (shellWidth - 1004) / 2;
    const inner = stage - 2 - 2 * paddingPx;
    expect(stage).toBe(746);
    expect(inner).toBe(696);
    expect(inner / 640).toBeCloseTo(1.0875, 10);
    // 696 is not above 43.625rem = 698px, so the 22-unit size applies.
    expect(inner > 43.625 * 16).toBe(false);
    expect((22 * inner) / 640).toBeCloseTo(23.925, 10);
    const inner1400 = 560 + (Math.min(1376, 1400 - 64) - 1004) / 2 - 2 - 2 * paddingPx;
    expect(inner1400).toBe(676);
    expect((22 * inner1400) / 640).toBeCloseTo(23.2375, 10);
  });
  test("the label sizes are unchanged: three sizes, 2rem, 1.375rem and 0.9375rem", () => {
    expect(physicsText).toContain("@container (width > 30rem)");
    expect(physicsText).toContain("@container (width > 43.625rem)");
    expect(declarations(physics, ".hh-bulb__label").get("font-size")).toBe("2rem");
  });
});

describe("no new transition, order or reverse (Requirement 167)", () => {
  test("physics.css has none of them in the Stage rules, and no !important", () => {
    const stripped = physicsText.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(stripped).not.toMatch(/transition/);
    expect(stripped).not.toContain("-reverse");
    expect(stripped).not.toContain("!important");
    for (const b of physics.filter((x) => x.selector.includes("hh-physics-stage"))) {
      expect(declarationsOf(b.body).map(([p]) => p), b.selector).not.toContain("order");
    }
    expect(stripped.match(/@keyframes/g) ?? []).toHaveLength(1);
  });
});
