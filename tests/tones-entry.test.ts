import { expect, test } from "vitest";

// Task 1.3: the package entry skeleton/tones resolves by package name.
test("skeleton/tones resolves by package name", async () => {
  const tones = await import("skeleton/tones");
  expect(tones).toBeDefined();
});
