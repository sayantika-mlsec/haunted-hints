import { describe, expect, it } from "vitest";
import { createSoundModule, GAIN_CEILING, type AudioContextLike } from "skeleton/tones";

// A fake audio context that records what the module asks for. currentTime is 0, so a stop time is a length.
interface FakeParam {
  value: number;
  ramps: number[];
  setValueAtTime(v: number, t: number): void;
  linearRampToValueAtTime(v: number, t: number): void;
  exponentialRampToValueAtTime(v: number, t: number): void;
}
const param = (): FakeParam => {
  const p: FakeParam = {
    value: 1,
    ramps: [],
    setValueAtTime() {},
    linearRampToValueAtTime(v) {
      p.ramps.push(v);
    },
    exponentialRampToValueAtTime() {},
  };
  return p;
};
interface Fake {
  ctx: AudioContextLike;
  stops: number[];
  starts: number[];
  gains: { gain: FakeParam; to: unknown[] }[];
  destination: object;
  resumed: number;
  created: number;
}
const makeFake = (state = "running"): Fake => {
  const fake: Fake = { ctx: null as never, stops: [], starts: [], gains: [], destination: {}, resumed: 0, created: 0 };
  fake.ctx = {
    currentTime: 0,
    state,
    destination: fake.destination,
    resume() {
      fake.resumed += 1;
    },
    createGain() {
      const g = { gain: param(), to: [] as unknown[], connect(d: unknown) { g.to.push(d); } };
      fake.gains.push(g);
      return g;
    },
    createOscillator() {
      return {
        type: "",
        frequency: param(),
        connect() {},
        start(t: number) { fake.starts.push(t); },
        stop(t: number) { fake.stops.push(t); },
      };
    },
  };
  return fake;
};
const withFake = (state?: string) => {
  const fake = makeFake(state);
  const sound = createSoundModule(() => {
    fake.created += 1;
    return fake.ctx;
  });
  return { fake, sound };
};
const length = (f: Fake): number => Math.max(...f.stops);

describe("sound module durations (fake audio context)", () => {
  it("wrong ends at 0.55 s, under 0.6 s", () => {
    // One voice: start 0 + length 0.55 = 0.55 s. 0.55 < 0.6.
    const { fake, sound } = withFake();
    sound.playWrong();
    expect(length(fake)).toBeCloseTo(0.55, 10);
    expect(length(fake)).toBeLessThan(0.6);
  });

  it("correct ends at 0.58 s", () => {
    // Voices: 0 + 0.5 = 0.5 and 0.08 + 0.5 = 0.58. The latest is 0.58 s.
    const { fake, sound } = withFake();
    sound.playCorrect();
    expect(length(fake)).toBeCloseTo(0.58, 10);
  });

  it("solved ends at 0.67 s, a short flourish under 1 s", () => {
    // Four notes 0.09 s apart: the last starts at 3 x 0.09 = 0.27 and lasts 0.4, so it ends at 0.67 s.
    const { fake, sound } = withFake();
    sound.playSolved();
    expect(fake.starts.length).toBe(4);
    expect(length(fake)).toBeCloseTo(0.67, 10);
    expect(length(fake)).toBeLessThan(1);
  });

  it("warning ends at 1.2 s, a low bell", () => {
    // Voices: 0 + 1.2 = 1.2 and 0 + 0.8 = 0.8. The latest is 1.2 s.
    const { fake, sound } = withFake();
    sound.playWarning();
    expect(length(fake)).toBeCloseTo(1.2, 10);
  });
});

describe("sound module gain ceiling", () => {
  it("sets the master gain to 0.25 and routes every voice through it", () => {
    // Master 0.25. Loudest voice peak 0.8 gives 0.8 x 0.25 = 0.2 of full scale, never above 0.25.
    const { fake, sound } = withFake();
    sound.playWrong();
    sound.playCorrect();
    sound.playSolved();
    sound.playWarning();
    expect(GAIN_CEILING).toBe(0.25);
    const master = fake.gains[0];
    expect(master.gain.value).toBe(0.25);
    expect(master.to).toEqual([fake.destination]);
    const voices = fake.gains.slice(1);
    expect(voices.length).toBe(1 + 2 + 4 + 2);
    for (const v of voices) {
      expect(v.to).toEqual([master]);
      for (const peak of v.gain.ramps) expect(peak * GAIN_CEILING).toBeLessThanOrEqual(0.25);
    }
  });

  it("takes no volume argument", () => {
    const { sound } = withFake();
    expect(sound.playWrong.length).toBe(0);
    expect(sound.playCorrect.length).toBe(0);
    expect(sound.playSolved.length).toBe(0);
    expect(sound.playWarning.length).toBe(0);
  });
});

describe("sound module context, mute and missing Web Audio", () => {
  it("builds no context before the first play, then creates it once", () => {
    // 0 plays: 0 contexts. 2 plays: 1 context.
    const { fake, sound } = withFake();
    expect(fake.created).toBe(0);
    sound.playCorrect();
    sound.playCorrect();
    expect(fake.created).toBe(1);
  });

  it("resumes a suspended context on play", () => {
    const { fake, sound } = withFake("suspended");
    sound.playCorrect();
    expect(fake.resumed).toBe(1);
  });

  it("starts unmuted, makes no sound and no context while muted", () => {
    const { fake, sound } = withFake();
    expect(sound.isMuted()).toBe(false);
    sound.setMuted(true);
    expect(sound.isMuted()).toBe(true);
    sound.playWrong();
    expect(fake.created).toBe(0);
    expect(fake.starts.length).toBe(0);
    sound.setMuted(false);
    sound.playWrong();
    expect(fake.starts.length).toBe(1);
  });

  it("stays silent with no error when Web Audio is missing or throws", () => {
    const none = createSoundModule(() => null);
    expect(() => none.playSolved()).not.toThrow();
    const broken = createSoundModule(() => {
      throw new Error("no audio");
    });
    expect(() => broken.playWarning()).not.toThrow();
    // The default module in a test environment with no AudioContext is also silent.
    expect(() => createSoundModule().playWrong()).not.toThrow();
  });
});
