import { describe, expect, it } from "vitest";
import { checkParity } from "skeleton";
import type { Catalogues, LessonConfig } from "skeleton";
import {
  PHYSICS_CATALOGUES,
  createEngineOrThrow,
  mergeOrThrow,
} from "../../apps/physics/src/catalogues";
import { makeDecimalsFor } from "../../apps/physics/src/decimals";
import { makeLesson, testCatalogues } from "../fixtures/arithmetic";

const entry = (text: string) => ({ text, review: "needs-review" as const });

describe("mergeOrThrow", () => {
  it("names the key and Language on a collision", () => {
    const a: Catalogues = { en: { "k.one": "a" }, bn: {} };
    const b: Catalogues = { en: { "k.one": "b" }, bn: {} };
    expect(() => mergeOrThrow([a, b])).toThrow(/"k\.one" \(en\)/);
    const c: Catalogues = { en: {}, bn: { "k.two": entry("x") } };
    const d: Catalogues = { en: {}, bn: { "k.two": entry("y") } };
    expect(() => mergeOrThrow([c, d])).toThrow(/"k\.two" \(bn\)/);
  });

  it("returns the merged catalogue when nothing collides", () => {
    const a: Catalogues = { en: { "k.one": "a" }, bn: { "k.one": entry("x") } };
    const b: Catalogues = { en: { "k.two": "b" }, bn: { "k.two": entry("y") } };
    const merged = mergeOrThrow([a, b]);
    expect(Object.keys(merged.en).sort()).toEqual(["k.one", "k.two"]);
    expect(Object.keys(merged.bn).sort()).toEqual(["k.one", "k.two"]);
  });
});

describe("createEngineOrThrow", () => {
  const lesson = makeLesson({ budget: 5 });
  const catalogues = testCatalogues(lesson);

  it("returns an engine for a valid lesson", () => {
    const engine = createEngineOrThrow(lesson, catalogues, "en");
    expect(engine.getState().phase).toBe("predict");
  });

  it("throws with the code for an unsupported language", () => {
    expect(() => createEngineOrThrow(lesson, catalogues, "fr" as never)).toThrow(
      /language-unsupported/,
    );
  });

  it("throws config-invalid with the path when the Problem list is missing", () => {
    const bad: LessonConfig = { ...lesson, problems: [] };
    expect(() => createEngineOrThrow(bad, catalogues, "en")).toThrow(
      /config-invalid.*\$\.problems|config-invalid: \$/,
    );
  });

  it("throws config-invalid with the path when a key is missing", () => {
    const en = { ...catalogues.en };
    delete en["fx.predict.1"];
    expect(() => createEngineOrThrow(lesson, { en, bn: catalogues.bn }, "en")).toThrow(
      /config-invalid.*\$\.predict\.keys\[0\]/,
    );
  });

  it("lists every error path for config-invalid", () => {
    const en = { ...catalogues.en };
    delete en["fx.predict.1"];
    delete en["fx.observe.1"];
    let message = "";
    try {
      createEngineOrThrow(lesson, { en, bn: catalogues.bn }, "en");
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("config-invalid");
    expect(message).toContain("$.predict.keys[0]");
    expect(message).toContain("$.observe.keys[0]");
  });
});

describe("makeDecimalsFor", () => {
  const decimalsFor = makeDecimalsFor({ "a-1": 2, "b-1": 0 });

  it("returns the table value", () => {
    expect(decimalsFor("a-1")).toBe(2);
    expect(decimalsFor("b-1")).toBe(0);
  });

  it("rejects an unknown id and names it", () => {
    expect(() => decimalsFor("zzz-9")).toThrow(/zzz-9/);
    expect(() => decimalsFor("toString")).toThrow(/toString/);
  });

  it("requires its argument", () => {
    expect(decimalsFor.length).toBe(1);
  });
});

describe("physics catalogue files", () => {
  it("pass checkParity", () => {
    expect(checkParity(PHYSICS_CATALOGUES).status).toBe("ok");
  });

  it("hold no key without the physics. prefix", () => {
    for (const language of ["en", "bn"] as const) {
      const bad = Object.keys(PHYSICS_CATALOGUES[language]).filter((k) => !k.startsWith("physics."));
      expect(bad).toEqual([]);
    }
  });
});
