// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.location.hash = "";
  document.title = "";
});

const title = (language: Language): string => translate(STATIC_CATALOGUES, "trade.app.title", language);

function renderApp() {
  const applyTitle = vi.fn((text: string): void => {
    document.title = text;
  });
  render(<TradeApp applyTitle={applyTitle} />);
  return applyTitle;
}

function switchTo(language: Language): void {
  const button = document.querySelector(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  fireEvent.click(button);
}

describe("TradeApp shell", () => {
  it("renders the title and sets the document title", () => {
    const applyTitle = renderApp();
    expect(document.querySelector("h1")?.textContent).toBe(title("en"));
    expect(applyTitle).toHaveBeenCalledWith(title("en"));
    expect(document.title).toBe(title("en"));
  });

  it("switches English and Bengali with an invalid position", () => {
    renderApp();
    const root = (): Element | null => document.querySelector(".hh-root");
    expect(root()?.getAttribute("lang")).toBe("en");
    switchTo("bn");
    expect(root()?.getAttribute("lang")).toBe("bn");
    expect(document.querySelector("h1")?.textContent).toBe(title("bn"));
    expect(document.title).toBe(title("bn"));
    switchTo("en");
    expect(root()?.getAttribute("lang")).toBe("en");
    expect(document.querySelector("h1")?.textContent).toBe(title("en"));
  });

  it("makes no network call and uses no storage", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const getItem = vi.spyOn(proto, "getItem");
    const setItem = vi.spyOn(proto, "setItem");
    renderApp();
    switchTo("bn");
    switchTo("en");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getItem).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("ignores the hash", () => {
    window.location.hash = "#lesson-2";
    renderApp();
    expect(document.querySelector("h1")?.textContent).toBe(title("en"));
    expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe("en");
    expect(window.location.hash).toBe("#lesson-2");
  });
});
