// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { FinishBox } from "../../apps/trade-checker/ui/finish-box";
import type { PlannedStep } from "../../apps/trade-checker/src/learn/plan";

afterEach(cleanup);

const steps: PlannedStep[] = [
  { id: "shares", answer: 12, unit: null, decimals: 0, answerText: "12" },
  { id: "price-risk", answer: 48, unit: "$", decimals: 2, answerText: "48.00" },
];

describe("Finish box answers", () => {
  it("shows the symbol right before a money answer and leaves a share count as it was", () => {
    // Money: "$" + "48.00" = "$48.00". Shares: "12" with nothing before or after it.
    const { container } = render(<FinishBox steps={steps} onPractiseAgain={vi.fn()} t={(key) => key} />);
    const items = Array.from(container.querySelectorAll(".trade-finish-answers li")).map((li) => li.textContent ?? "");
    expect(items[0]!.endsWith("12")).toBe(true);
    expect(items[0]).not.toContain("\u00a0");
    expect(items[1]!.endsWith("$48.00")).toBe(true);
  });
});
