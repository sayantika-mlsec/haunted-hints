// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

function find(): { button: HTMLElement; block: HTMLElement } {
  render(<TradeApp applyTitle={vi.fn()} />);
  const section = document.querySelector(".trade-assumptions");
  const holder = section?.closest(".trade-details-block");
  const button = document.querySelector<HTMLElement>(`button[aria-controls="${holder?.id ?? ""}"]`);
  if (button === null) throw new Error("no assumptions button");
  const block = document.getElementById(button.getAttribute("aria-controls") ?? "");
  if (block === null) throw new Error("no assumptions block");
  return { button, block };
}

describe("Assumptions list place", () => {
  it("puts the block right after its button, in the trade-details wrapper", () => {
    const { button, block } = find();
    expect(button.nextElementSibling).toBe(block);
    expect(block.parentElement).toBe(button.parentElement);
    expect(block.querySelector(".trade-assumptions")).not.toBeNull();
  });

  it("is closed on load and opens with the button", () => {
    const { button, block } = find();
    expect(block.hidden).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(block.hidden).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });
});
