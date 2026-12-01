// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { simulateAccounts } from "../../apps/trade-checker/src/simulator/accounts";
import { simulateStreaks } from "../../apps/trade-checker/src/simulator/simulate";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

// Both wrappers call the real function, so the results are real and the calls can be counted.
vi.mock("../../apps/trade-checker/src/simulator/accounts", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../apps/trade-checker/src/simulator/accounts")>();
  return { ...real, simulateAccounts: vi.fn(real.simulateAccounts) };
});
vi.mock("../../apps/trade-checker/src/simulator/simulate", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../apps/trade-checker/src/simulator/simulate")>();
  return { ...real, simulateStreaks: vi.fn(real.simulateStreaks) };
});

afterEach(() => {
  cleanup();
  vi.mocked(simulateAccounts).mockClear();
  vi.mocked(simulateStreaks).mockClear();
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);
const accountCalls = (): number => vi.mocked(simulateAccounts).mock.calls.length;
const streakCalls = (): number => vi.mocked(simulateStreaks).mock.calls.length;

function control(label: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}

function edit(labelKey: string, value: string): void {
  fireEvent.change(control(text(labelKey)), { target: { value } });
}

function openTab(key: "check" | "learn" | "simulate"): void {
  const name = text("trade.tabs." + key);
  const tabs = Array.from(document.querySelectorAll('[role="tab"]')).filter((el) => el.textContent === name);
  expect(tabs).toHaveLength(1);
  fireEvent.click(tabs[0]);
}

function language(code: Language): void {
  const button = document.querySelector<HTMLElement>(`.hh-language button[lang="${code}"]`);
  if (button === null) throw new Error("no language button");
  fireEvent.click(button);
}

function runAgain(): void {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === text("trade.sim.run-again"));
  expect(found).toHaveLength(1);
  fireEvent.click(found[0]);
}

function ready(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  openTab("simulate");
  edit("trade.sim.field.win-rate", "50");
}

describe("Account simulation call count (Requirement 159)", () => {
  it("makes no call before the win rate is typed", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(accountCalls()).toBe(0);
  });

  it("calls once for the first ready render, with no extra call of simulateStreaks", () => {
    ready();
    expect(accountCalls()).toBe(1);
    expect(streakCalls()).toBe(1);
  });

  it("makes no new call after a language change, a tab change or a Check length change", () => {
    ready();
    language("bn");
    language("en");
    for (const tab of ["check", "learn", "simulate"] as const) openTab(tab);
    edit("trade.sim.field.streak", "8");
    expect(accountCalls()).toBe(1);
    expect(streakCalls()).toBe(1);
  });

  it("makes one more call for each change of win rate, trades per run, seed, account, win size and loss size", () => {
    // Each change below changes one argument of the account simulation, so each adds exactly one call.
    ready();
    expect(accountCalls()).toBe(1);
    openTab("simulate");
    edit("trade.sim.field.win-rate", "60");
    expect(accountCalls()).toBe(2);
    edit("trade.sim.field.trades", "60");
    expect(accountCalls()).toBe(3);
    runAgain();
    expect(accountCalls()).toBe(4);
    edit("trade.field.account", "3000");
    expect(accountCalls()).toBe(5);
    edit("trade.field.stop", "95");
    expect(accountCalls()).toBe(6);
    edit("trade.field.target", "106");
    expect(accountCalls()).toBe(7);
  });

  it("leaves simulateStreaks alone when only the account, the stop or the target changes", () => {
    ready();
    expect(streakCalls()).toBe(1);
    edit("trade.field.account", "3000");
    edit("trade.field.stop", "95");
    edit("trade.field.target", "106");
    expect(streakCalls()).toBe(1);
  });

  it("makes no call while a simulator input error exists", () => {
    ready();
    expect(accountCalls()).toBe(1);
    edit("trade.sim.field.trades", "0");
    expect(accountCalls()).toBe(1);
  });
});
