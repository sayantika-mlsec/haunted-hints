// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

describe("Assumptions scroll block", () => {
  it("is focusable, named, closed on load and still controlled by its button", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const scroll = document.querySelector<HTMLElement>(".trade-assumptions-scroll");
    expect(scroll).not.toBeNull();
    expect(scroll?.getAttribute("tabindex")).toBe("0");
    expect(scroll?.getAttribute("aria-label") ?? "").not.toBe("");
    const block = scroll?.closest<HTMLElement>(".trade-details-block");
    const button = document.querySelector(`button[aria-controls="${block?.id ?? ""}"]`);
    expect(button).not.toBeNull();
    expect(block?.hidden).toBe(true);
    expect(button?.previousElementSibling).toBeNull();
    expect(button?.nextElementSibling).toBe(block);
  });
});
