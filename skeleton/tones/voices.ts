// The five sound recipes. Each sound is a short list of voices. A voice is one oscillator with
// a fast fade-in and a fade-out. Times are in seconds from the moment the sound starts.

export type SoundName = "wrong" | "correct" | "solved" | "warning";

export interface Voice {
  readonly type: "sine" | "triangle";
  /** Start pitch in Hz. */
  readonly from: number;
  /** End pitch in Hz. Equal to `from` for a steady note. */
  readonly to: number;
  /** Seconds after the sound starts. */
  readonly start: number;
  /** Length of the voice in seconds. */
  readonly length: number;
  /** Peak level of this voice, from 0 to 1, before the master ceiling. */
  readonly peak: number;
}

/** Fade-in time of every voice, in seconds. */
export const ATTACK = 0.02;

/** The level a voice starts and ends on. It is above zero because an exponential ramp cannot reach zero. */
export const FLOOR = 0.0001;

const note = (hz: number, start: number, length: number, peak: number): Voice => ({
  type: "sine",
  from: hz,
  to: hz,
  start,
  length,
  peak,
});

export const VOICES: Readonly<Record<SoundName, readonly Voice[]>> = {
  // Candle snuff: one low note that slides down from 220 Hz to 110 Hz. It ends at 0 + 0.45 = 0.45 s.
  wrong: [{ type: "triangle", from: 220, to: 110, start: 0, length: 0.45, peak: 0.8 }],
  // Soft chime: A5 and E6 together with a short offset. It ends at 0.08 + 0.5 = 0.58 s.
  correct: [note(880, 0, 0.5, 0.6), note(1318.5, 0.08, 0.5, 0.4)],
  // Brighter flourish: C5, E5, G5, C6 each 0.09 s apart. It ends at 3 x 0.09 + 0.4 = 0.67 s.
  solved: [
    note(523.25, 0, 0.3, 0.6),
    note(659.25, 0.09, 0.3, 0.6),
    note(783.99, 0.18, 0.3, 0.6),
    note(1046.5, 0.27, 0.4, 0.7),
  ],
  // Low bell: G3 with a softer octave above. It ends at 0 + 1.2 = 1.2 s.
  warning: [note(196, 0, 1.2, 0.8), note(392, 0, 0.8, 0.3)],
};

/** The time at which the last voice of a sound ends, in seconds. */
export const soundLength = (name: SoundName): number =>
  Math.max(...VOICES[name].map((v) => v.start + v.length));
