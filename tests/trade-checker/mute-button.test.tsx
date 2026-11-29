// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { setMuted } from "skeleton/tones";
import { MuteButton } from "../../apps/trade-checker/ui/mute-button";

const LABEL = "Mute sounds";

beforeEach(() => {
  setMuted(false);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setMuted(false);
});

function pressed(): string | null {
  return screen.getByRole("button", { name: LABEL }).getAttribute("aria-pressed");
}

describe("Trade Mute_Button", () => {
  it("starts unpressed, mutes on one click and unmutes on the second", () => {
    render(<MuteButton t={() => LABEL} />);
    expect(pressed()).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: LABEL }));
    expect(pressed()).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: LABEL }));
    expect(pressed()).toBe("false");
  });

  it("keeps the same label text in all three states", () => {
    render(<MuteButton t={() => LABEL} />);
    // The icon span is aria-hidden; the label is the last child node of the button.
    const labelText = (): string => screen.getByRole("button", { name: LABEL }).lastChild?.textContent ?? "";
    const texts: string[] = [labelText()];
    fireEvent.click(screen.getByRole("button", { name: LABEL }));
    texts.push(labelText());
    fireEvent.click(screen.getByRole("button", { name: LABEL }));
    texts.push(labelText());
    expect(texts).toEqual([LABEL, LABEL, LABEL]);
  });

  it("uses no storage and no cookie", () => {
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const getItem = vi.spyOn(proto, "getItem");
    const setItem = vi.spyOn(proto, "setItem");
    const removeItem = vi.spyOn(proto, "removeItem");
    const clear = vi.spyOn(proto, "clear");
    const cookie = document.cookie;
    render(<MuteButton t={() => LABEL} />);
    fireEvent.click(screen.getByRole("button", { name: LABEL }));
    fireEvent.click(screen.getByRole("button", { name: LABEL }));
    expect(getItem).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
  });
});
