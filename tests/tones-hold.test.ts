import { describe, expect, it } from "vitest";
import { createSoundModule, type AudioContextLike } from "skeleton/tones";

// Task 12.2 (Requirement 146): the hold. A voice with a hold keeps its peak until `hold` seconds after it
// starts, and then fades. A fake audio context records every call on each level. currentTime is 0.
type Call = ["set" | "linear" | "expo", number, number];
interface FakeParam {
  value: number;
  calls: Call[];
  setValueAtTime(v: number, t: number): void;
  linearRampToValueAtTime(v: number, t: number): void;
  exponentialRampToValueAtTime(v: number, t: number): void;
}
const param = (): FakeParam => {
  const p: FakeParam = {
    value: 1,
    calls: [],
    setValueAtTime(v, t) {
      p.calls.push(["set", v, t]);
    },
    linearRampToValueAtTime(v, t) {
      p.calls.push(["linear", v, t]);
    },
    exponentialRampToValueAtTime(v, t) {
      p.calls.push(["expo", v, t]);
    },
  };
  return p;
};
interface FakeGain {
  gain: FakeParam;
  connect(d: unknown): void;
}
interface FakeOsc {
  type: string;
  frequency: FakeParam;
  connect(d: unknown): void;
  start(t: number): void;
  stop(t: number): void;
}
const withFake = () => {
  const gains: FakeGain[] = [];
  const oscs: FakeOsc[] = [];
  const ctx: AudioContextLike = {
    currentTime: 0,
    state: "running",
    destination: {},
    resume() {},
    createGain() {
      const g: FakeGain = { gain: param(), connect() {} };
      gains.push(g);
      return g;
    },
    createOscillator() {
      const o: FakeOsc = { type: "", frequency: param(), connect() {}, start() {}, stop() {} };
      oscs.push(o);
      return o;
    },
  };
  return { gains, oscs, sound: createSoundModule(() => ctx) };
};
// Level gains of the voices: the first gain is the master.
const levels = (gains: FakeGain[]): FakeParam[] => gains.slice(1).map((g) => g.gain);
const closeTo = (n: number) => expect.closeTo(n, 10);

describe("hold keeps the peak until the hold time, then fades", () => {
  it("wrong: start 0.0001, rise to 0.7 at 0.08, hold 0.7 until 0.38, fade to 0.0001 at 0.55", () => {
    // Voice starts at 0 and ends at 0 + 0.55. Hold 0.38 s after the start: the level is set again at 0 + 0.38.
    const { gains, sound } = withFake();
    sound.playWrong();
    expect(levels(gains)[0]?.calls).toEqual([
      ["set", 0.0001, 0],
      ["linear", 0.7, closeTo(0.08)],
      ["set", 0.7, closeTo(0.38)],
      ["expo", 0.0001, closeTo(0.55)],
    ]);
  });

  it("reveal: the two voices hold until 1.15 s and 0.05 + 1.1 = 1.15 s", () => {
    // Voice 1 starts at 0, hold 1.15 -> 1.15. Voice 2 starts at 0.05, hold 1.1 -> 0.05 + 1.1 = 1.15.
    const { gains, sound } = withFake();
    sound.playReveal();
    const [first, second] = levels(gains);
    expect(first?.calls[2]).toEqual(["set", 0.5, closeTo(1.15)]);
    expect(second?.calls[2]).toEqual(["set", 0.3, closeTo(1.15)]);
  });

  it("opening: the two voices hold until 1.5 s and 0.5 + 1.1 = 1.6 s", () => {
    // Voice 1 starts at 0, hold 1.5 -> 1.5. Voice 2 starts at 0.5, hold 1.1 -> 0.5 + 1.1 = 1.6.
    const { gains, sound } = withFake();
    sound.playOpening();
    const [first, second] = levels(gains);
    expect(first?.calls[2]).toEqual(["set", 0.5, closeTo(1.5)]);
    expect(second?.calls[2]).toEqual(["set", 0.35, closeTo(1.6)]);
  });

  it("every hold is after the attack and before the end, so the fade has a length", () => {
    const { gains, sound } = withFake();
    sound.playWrong();
    sound.playReveal();
    sound.playOpening();
    for (const p of levels(gains)) {
      const attackAt = p.calls.find((c) => c[0] === "linear")?.[2] as number;
      // Call order is set (floor), linear (attack), set (hold), expo (fade).
      expect(p.calls.map((c) => c[0])).toEqual(["set", "linear", "set", "expo"]);
      const holdAt = p.calls[2]?.[2] as number;
      const endAt = p.calls.find((c) => c[0] === "expo")?.[2] as number;
      expect(holdAt).toBeGreaterThan(attackAt);
      expect(holdAt).toBeLessThan(endAt);
    }
  });
});

describe("voices without a hold are unchanged", () => {
  it("correct, solved and warning make no extra level call", () => {
    // Each voice makes three calls: set, linear, expo. A hold would add a fourth.
    const { gains, sound } = withFake();
    sound.playCorrect();
    sound.playSolved();
    sound.playWarning();
    for (const p of levels(gains)) expect(p.calls.map((c) => c[0])).toEqual(["set", "linear", "expo"]);
  });

  it("the pitches of a held sound do not change", () => {
    const { oscs, sound } = withFake();
    sound.playWrong();
    expect((oscs[0] as FakeOsc).frequency.calls.map((c) => c[1])).toEqual([330, 392, 311, 262]);
  });
});
