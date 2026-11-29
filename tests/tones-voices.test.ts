import { describe, expect, it } from "vitest";
import { createSoundModule, GAIN_CEILING, type AudioContextLike } from "skeleton/tones";

// Task 12.1 (Requirement 146): the wavering voices, the opening, the drone, and mute and hidden.
// A fake audio context records what the module asks for. currentTime is 0, so a time is a length.
interface FakeParam {
  value: number;
  setAt: [number, number][];
  linear: [number, number][];
  expo: [number, number][];
  setValueAtTime(v: number, t: number): void;
  linearRampToValueAtTime(v: number, t: number): void;
  exponentialRampToValueAtTime(v: number, t: number): void;
}
const param = (): FakeParam => {
  const p: FakeParam = {
    value: 1,
    setAt: [],
    linear: [],
    expo: [],
    setValueAtTime(v, t) {
      p.setAt.push([v, t]);
    },
    linearRampToValueAtTime(v, t) {
      p.linear.push([v, t]);
    },
    exponentialRampToValueAtTime(v, t) {
      p.expo.push([v, t]);
    },
  };
  return p;
};
interface FakeOsc {
  type: string;
  frequency: FakeParam;
  starts: number[];
  stops: number[];
  connect(d: unknown): void;
  start(t: number): void;
  stop(t: number): void;
}
interface FakeGain {
  gain: FakeParam;
  connect(d: unknown): void;
}
interface Fake {
  ctx: AudioContextLike;
  oscs: FakeOsc[];
  gains: FakeGain[];
  created: number;
}
const makeFake = (): Fake => {
  const fake: Fake = { ctx: null as never, oscs: [], gains: [], created: 0 };
  fake.ctx = {
    currentTime: 0,
    state: "running",
    destination: {},
    resume() {},
    createGain() {
      const g: FakeGain = { gain: param(), connect() {} };
      fake.gains.push(g);
      return g;
    },
    createOscillator() {
      const o: FakeOsc = {
        type: "",
        frequency: param(),
        starts: [],
        stops: [],
        connect() {},
        start(t) {
          o.starts.push(t);
        },
        stop(t) {
          o.stops.push(t);
        },
      };
      fake.oscs.push(o);
      return o;
    },
  };
  return fake;
};
const withFake = () => {
  const fake = makeFake();
  const sound = createSoundModule(() => {
    fake.created += 1;
    return fake.ctx;
  });
  return { fake, sound };
};
const endOf = (f: Fake): number => Math.max(...f.oscs.flatMap((o) => o.stops));
const master = (f: Fake): FakeGain => f.gains[0] as FakeGain;

describe("durations of the new sounds", () => {
  it("wrong ends at 0.55 s and glides 330, 392, 311, 262 Hz", () => {
    // One voice: 0 + 0.55 = 0.55 s. Pitch points: 392 at 0.14, 311 at 0.30, then 262 at the end 0.55.
    const { fake, sound } = withFake();
    sound.playWrong();
    expect(endOf(fake)).toBeCloseTo(0.55, 10);
    const osc = fake.oscs[0] as FakeOsc;
    expect(osc.frequency.setAt).toEqual([[330, 0]]);
    expect(osc.frequency.expo.map(([hz]) => hz)).toEqual([392, 311, 262]);
    expect(osc.frequency.expo.map(([, t]) => t)).toEqual([0.14, 0.3, 0.55].map((t) => expect.closeTo(t, 10)));
  });

  it("wrong fades in over 0.08 s to a peak of 0.7", () => {
    const { fake, sound } = withFake();
    sound.playWrong();
    const level = fake.gains[1] as FakeGain;
    expect(level.gain.linear).toEqual([[0.7, 0.08]]);
  });

  it("a voice with no attack uses the default 0.02 s", () => {
    const { fake, sound } = withFake();
    sound.playCorrect();
    expect((fake.gains[1] as FakeGain).gain.linear[0]?.[1]).toBeCloseTo(0.02, 10);
  });

  it("reveal ends at 1.6 s with two voices", () => {
    // Voices: 0 + 1.6 = 1.6 and 0.05 + 1.55 = 1.6. The latest is 1.6 s.
    const { fake, sound } = withFake();
    sound.playReveal();
    expect(fake.oscs.length).toBe(2);
    expect(endOf(fake)).toBeCloseTo(1.6, 10);
    expect(fake.oscs.map((o) => o.type)).toEqual(["sine", "triangle"]);
    expect(fake.oscs[1]?.starts[0]).toBeCloseTo(0.05, 10);
  });

  it("opening ends at 2.4 s with two voices", () => {
    // Voices: 0 + 2.4 = 2.4 and 0.5 + 1.7 = 2.2. The latest is 2.4 s.
    const { fake, sound } = withFake();
    sound.playOpening();
    expect(fake.oscs.length).toBe(2);
    expect(endOf(fake)).toBeCloseTo(2.4, 10);
  });

  it("opening plays once", () => {
    const { fake, sound } = withFake();
    sound.playOpening();
    sound.playOpening();
    expect(fake.oscs.length).toBe(2);
  });
});

describe("volume cap including the drone", () => {
  it("keeps every voice and drone level at or under 1 before the 0.25 master", () => {
    // Loudest voice peak 0.8 x 0.25 = 0.2. Drone peaks 0.1, 0.1, 0.04 are lower still.
    const { fake, sound } = withFake();
    sound.playWrong();
    sound.playReveal();
    sound.playOpening();
    sound.startDrone();
    expect(master(fake).gain.value).toBe(GAIN_CEILING);
    expect(GAIN_CEILING).toBe(0.25);
    const levels = fake.gains.slice(1);
    // 1 + 2 + 2 voices and 3 drone sines.
    expect(levels.length).toBe(8);
    for (const level of levels) {
      for (const [peak] of level.gain.linear) expect(peak * GAIN_CEILING).toBeLessThanOrEqual(0.25);
    }
  });

  it("starts three steady sines that fade in over 3 s and never stop", () => {
    const { fake, sound } = withFake();
    sound.startDrone();
    expect(fake.oscs.map((o) => o.frequency.setAt[0]?.[0])).toEqual([146.8, 148.2, 220]);
    expect(fake.oscs.every((o) => o.type === "sine" && o.stops.length === 0)).toBe(true);
    expect(fake.gains.slice(1).map((g) => g.gain.linear[0])).toEqual([
      [0.1, 3],
      [0.1, 3],
      [0.04, 3],
    ]);
  });
});

describe("mute and hidden", () => {
  it("set the master gain to 0 and restore 0.25", () => {
    const { fake, sound } = withFake();
    sound.playCorrect();
    const m = master(fake);
    expect(m.gain.value).toBe(0.25);
    sound.setMuted(true);
    expect(m.gain.value).toBe(0);
    sound.setMuted(false);
    expect(m.gain.value).toBe(0.25);
    sound.setHidden(true);
    expect(m.gain.value).toBe(0);
    sound.setHidden(false);
    expect(m.gain.value).toBe(0.25);
  });

  it("stay at 0 until both are cleared", () => {
    const { fake, sound } = withFake();
    sound.playCorrect();
    sound.setMuted(true);
    sound.setHidden(true);
    sound.setMuted(false);
    expect(master(fake).gain.value).toBe(0);
    sound.setHidden(false);
    expect(master(fake).gain.value).toBe(0.25);
  });

  it("a context first created while hidden starts at 0", () => {
    const { fake, sound } = withFake();
    sound.setHidden(true);
    expect(fake.created).toBe(0);
    sound.playCorrect();
    expect(master(fake).gain.value).toBe(0);
    sound.setHidden(false);
    expect(master(fake).gain.value).toBe(0.25);
  });
});

describe("drone", () => {
  it("is not started while muted and starts on unmute", () => {
    const { fake, sound } = withFake();
    sound.setMuted(true);
    sound.startDrone();
    expect(fake.created).toBe(0);
    expect(fake.oscs.length).toBe(0);
    sound.setMuted(false);
    expect(fake.oscs.length).toBe(3);
    expect(master(fake).gain.value).toBe(0.25);
  });

  it("is never started twice", () => {
    const { fake, sound } = withFake();
    sound.startDrone();
    sound.startDrone();
    sound.setMuted(true);
    sound.setMuted(false);
    sound.startDrone();
    expect(fake.oscs.length).toBe(3);
  });

  it("does not start on unmute if it was never asked for", () => {
    const { fake, sound } = withFake();
    sound.setMuted(true);
    sound.setMuted(false);
    expect(fake.oscs.length).toBe(0);
  });
});
