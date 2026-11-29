import { ATTACK, FLOOR, VOICES, type SoundName } from "./voices";

// Web Audio only. No audio file is loaded. The types below describe only the parts of the
// Web Audio API that this module uses, so the file needs no DOM types.

interface ParamLike {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
  exponentialRampToValueAtTime(value: number, time: number): unknown;
}

interface NodeLike {
  connect(destination: unknown): unknown;
}

interface GainLike extends NodeLike {
  gain: ParamLike;
}

interface OscillatorLike extends NodeLike {
  type: string;
  frequency: ParamLike;
  start(when: number): void;
  stop(when: number): void;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly state: string;
  readonly destination: unknown;
  resume(): unknown;
  createGain(): GainLike;
  createOscillator(): OscillatorLike;
}

export type AudioContextFactory = () => AudioContextLike | null;

/** The fixed top level of every sound, as a share of full scale. No caller can change it. */
export const GAIN_CEILING = 0.25;

export interface SoundModule {
  playWrong(): void;
  playCorrect(): void;
  playSolved(): void;
  playWarning(): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
}

interface Host {
  AudioContext?: new () => AudioContextLike;
  webkitAudioContext?: new () => AudioContextLike;
  navigator?: { userActivation?: { hasBeenActive: boolean } };
}

/** Builds a context from the browser, or returns null when Web Audio is missing. */
const browserFactory: AudioContextFactory = () => {
  const host = globalThis as unknown as Host;
  const Ctor = host.AudioContext ?? host.webkitAudioContext;
  return Ctor ? new Ctor() : null;
};

/** False only when the browser reports that the learner has not acted on the page yet. */
const userHasActed = (): boolean => {
  const activation = (globalThis as unknown as Host).navigator?.userActivation;
  return activation === undefined || activation.hasBeenActive;
};

/**
 * Creates a sound module. Nothing is built here: the audio context is created, or resumed, on the
 * first `play*` call. Call each `play*` function only from a user event handler.
 * The optional factory exists for tests. It is not a volume control.
 */
export function createSoundModule(factory: AudioContextFactory = browserFactory): SoundModule {
  let muted = false; // in memory only; no storage
  let context: AudioContextLike | null = null;
  let master: GainLike | null = null;

  const play = (name: SoundName): void => {
    try {
      if (muted || !userHasActed()) return;
      if (context === null) {
        context = factory();
        if (context === null) return;
        master = context.createGain();
        master.gain.value = GAIN_CEILING;
        master.connect(context.destination);
      }
      if (context.state === "suspended") void Promise.resolve(context.resume()).catch(() => undefined);
      const ctx = context;
      const out = master as GainLike;
      const now = ctx.currentTime;
      for (const voice of VOICES[name]) {
        const begin = now + voice.start;
        const end = begin + voice.length;
        const osc = ctx.createOscillator();
        const level = ctx.createGain();
        osc.type = voice.type;
        osc.frequency.setValueAtTime(voice.from, begin);
        if (voice.to !== voice.from) osc.frequency.exponentialRampToValueAtTime(voice.to, end);
        level.gain.setValueAtTime(FLOOR, begin);
        level.gain.linearRampToValueAtTime(voice.peak, begin + ATTACK);
        level.gain.exponentialRampToValueAtTime(FLOOR, end);
        osc.connect(level);
        level.connect(out);
        osc.start(begin);
        osc.stop(end);
      }
    } catch {
      // Sound never raises an error to the learner.
    }
  };

  return {
    playWrong: () => play("wrong"),
    playCorrect: () => play("correct"),
    playSolved: () => play("solved"),
    playWarning: () => play("warning"),
    setMuted: (value) => {
      muted = value === true;
    },
    isMuted: () => muted,
  };
}
