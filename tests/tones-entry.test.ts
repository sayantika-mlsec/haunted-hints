import { expect, test } from "vitest";

// The package entry skeleton/tones resolves by package name.
test("skeleton/tones resolves by package name", async () => {
  const tones = await import("skeleton/tones");
  expect(tones).toBeDefined();
});
