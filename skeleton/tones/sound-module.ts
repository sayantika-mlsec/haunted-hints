import { ATTACK, DRONE, DRONE_FADE_IN, FLOOR, VOICES, type SoundName } from "./voices";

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
  playReveal(): void;
  /** Plays the opening swell once. Later calls do nothing. */
  playOpening(): void;
  /** Starts the continuous drone. It starts once, and waits for unmute while muted. */
  startDrone(): void;
  /** Silences the module while the page is hidden. */
  setHidden(hidden: boolean): void;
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
  let hidden = false;
  let context: AudioContextLike | null = null;
  let master: GainLike | null = null;
  let openingPlayed = false;
  let droneWanted = false;
  let droneStarted = false;

  /** The master level: 0 while muted or hidden, else the ceiling. */
  const masterLevel = (): number => (muted || hidden ? 0 : GAIN_CEILING);

  /** Returns the shared context, building it and the master gain on first use. Null when Web Audio is missing. */
  const ensure = (): { ctx: AudioContextLike; out: GainLike } | null => {
    if (context === null) {
      const built = factory();
      if (built === null) return null;
      const gain = built.createGain();
      gain.gain.value = masterLevel();
      gain.connect(built.destination);
      context = built;
      master = gain;
    }
    if (context.state === "suspended") void Promise.resolve(context.resume()).catch(() => undefined);
    return { ctx: context, out: master as GainLike };
  };

  const play = (name: SoundName): void => {
    try {
      if (muted || !userHasActed()) return;
      const audio = ensure();
      if (audio === null) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      for (const voice of VOICES[name]) {
        const begin = now + voice.start;
        const end = begin + voice.length;
        const osc = ctx.createOscillator();
        const level = ctx.createGain();
        osc.type = voice.type;
        osc.frequency.setValueAtTime(voice.from, begin);
        let last = voice.from;
        for (const bend of voice.bends ?? []) {
          osc.frequency.exponentialRampToValueAtTime(bend.hz, begin + bend.at);
          last = bend.hz;
        }
        if (voice.to !== last) osc.frequency.exponentialRampToValueAtTime(voice.to, end);
        level.gain.setValueAtTime(FLOOR, begin);
        level.gain.linearRampToValueAtTime(voice.peak, begin + (voice.attack ?? ATTACK));
        // Keep the peak until `hold`, so the pitch bends are heard before the fade-out.
        if (voice.hold !== undefined) level.gain.setValueAtTime(voice.peak, begin + voice.hold);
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

  /** Starts the three drone sines once, if the drone was asked for and sound is allowed. */
  const runDrone = (): void => {
    try {
      if (!droneWanted || droneStarted || muted || !userHasActed()) return;
      const audio = ensure();
      if (audio === null) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      for (const voice of DRONE) {
        const osc = ctx.createOscillator();
        const level = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(voice.hz, now);
        level.gain.setValueAtTime(FLOOR, now);
        level.gain.linearRampToValueAtTime(voice.peak, now + DRONE_FADE_IN);
        osc.connect(level);
        level.connect(out);
        osc.start(now);
      }
      droneStarted = true;
    } catch {
      // Sound never raises an error to the learner.
    }
  };

  const applyMaster = (): void => {
    try {
      if (master !== null) master.gain.value = masterLevel();
    } catch {
      // Sound never raises an error to the learner.
    }
  };

  return {
    playWrong: () => play("wrong"),
    playCorrect: () => play("correct"),
    playSolved: () => play("solved"),
    playWarning: () => play("warning"),
    playReveal: () => play("reveal"),
    playOpening: () => {
      if (openingPlayed || muted) return;
      openingPlayed = true;
      play("opening");
    },
    startDrone: () => {
      droneWanted = true;
      runDrone();
    },
    setHidden: (value) => {
      hidden = value === true;
      applyMaster();
    },
    setMuted: (value) => {
      muted = value === true;
      applyMaster();
      if (!muted) runDrone();
    },
    isMuted: () => muted,
  };
}
