// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Task 12.1 (Requirement 146): startAmbience in jsdom. The module is loaded fresh for each test, so its
// shared state starts clean, and a fake AudioContext is put on globalThis so the sounds can be counted.
interface Counts {
  oscs: number;
  masters: { value: number }[];
}
let counts: Counts;

const loadTones = async () => {
  vi.resetModules();
  counts = { oscs: 0, masters: [] };
  class FakeContext {
    currentTime = 0;
    state = "running";
    destination = {};
    private made = 0;
    resume() {}
    createGain() {
      const gain = {
        value: 1,
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
      };
      if (this.made === 0) counts.masters.push(gain);
      this.made += 1;
      return { gain, connect() {} };
    }
    createOscillator() {
      counts.oscs += 1;
      const frequency = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
      return { type: "", frequency, connect() {}, start() {}, stop() {} };
    }
  }
  vi.stubGlobal("AudioContext", FakeContext);
  return await import("skeleton/tones");
};

const setVisibility = (hidden: boolean): void => {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  document.body.innerHTML = '<button id="mute" type="button">m</button><p id="page">page</p>';
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "hidden");
});

describe("startAmbience in jsdom", () => {
  it("plays the opening and starts the drone on the first click only", async () => {
    // First click: opening 2 voices + drone 3 sines = 5 oscillators. Later clicks add none.
    const tones = await loadTones();
    const stop = tones.startAmbience();
    expect(counts.oscs).toBe(0);
    document.getElementById("page")?.click();
    expect(counts.oscs).toBe(5);
    document.getElementById("page")?.click();
    document.body.click();
    expect(counts.oscs).toBe(5);
    stop();
  });

  it("a click on a mute control that mutes first skips the opening and waits for unmute", async () => {
    const tones = await loadTones();
    const stop = tones.startAmbience();
    const mute = document.getElementById("mute") as HTMLElement;
    // This handler runs on the button, before the click bubbles up to window.
    mute.addEventListener("click", () => tones.setMuted(true));
    mute.click();
    expect(counts.oscs).toBe(0);
    document.getElementById("page")?.click();
    expect(counts.oscs).toBe(0);
    tones.setMuted(false);
    // The opening is skipped for good. Only the drone starts: 3 sines.
    expect(counts.oscs).toBe(3);
    tones.setMuted(true);
    tones.setMuted(false);
    expect(counts.oscs).toBe(3);
    stop();
  });

  it("silences on a hidden page and restores on a visible page", async () => {
    const tones = await loadTones();
    const stop = tones.startAmbience();
    document.getElementById("page")?.click();
    const master = counts.masters[0] as { value: number };
    expect(master.value).toBe(0.25);
    setVisibility(true);
    expect(master.value).toBe(0);
    setVisibility(false);
    expect(master.value).toBe(0.25);
    stop();
  });

  it("cleanup removes both listeners", async () => {
    const tones = await loadTones();
    const stop = tones.startAmbience();
    stop();
    document.getElementById("page")?.click();
    expect(counts.oscs).toBe(0);
    setVisibility(true);
    tones.playCorrect();
    expect((counts.masters[0] as { value: number }).value).toBe(0.25);
  });

  it("does nothing, and cleanup is safe, where window and document are missing", async () => {
    const tones = await loadTones();
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let stop: () => void = () => undefined;
    expect(() => {
      stop = tones.startAmbience();
    }).not.toThrow();
    expect(() => stop()).not.toThrow();
  });
});
