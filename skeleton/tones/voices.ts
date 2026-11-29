// The six sound recipes and the drone. Each sound is a short list of voices. A voice is one oscillator
// with a fade-in and a fade-out. Times are in seconds from the moment the sound starts.

export type SoundName = "wrong" | "correct" | "solved" | "warning" | "reveal" | "opening";

/** A pitch point inside a voice. `at` is seconds after the voice starts. */
export interface Bend {
  readonly hz: number;
  readonly at: number;
}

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
  /** Pitch points between `from` and `to`, in time order. The pitch glides through them (the waver). */
  readonly bends?: readonly Bend[];
  /** Fade-in time of this voice in seconds. Defaults to ATTACK. */
  readonly attack?: number;
  /** Seconds after the voice starts until which the level stays at its peak. The fade-out starts then. No hold: it fades at once. */
  readonly hold?: number;
}

/** Default fade-in time of a voice, in seconds. */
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
  // Wavering sigh: one sine that goes 330 -> 392 (at 0.14 s) -> 311 (at 0.30 s) -> 262 Hz. It ends at 0 + 0.55 = 0.55 s.
  // The level holds its peak until 0.38 s, so the bends at 0.14 s and 0.30 s are heard before the fade.
  wrong: [
    {
      type: "sine",
      from: 330,
      to: 262,
      start: 0,
      length: 0.55,
      peak: 0.7,
      attack: 0.08,
      hold: 0.38,
      bends: [
        { hz: 392, at: 0.14 },
        { hz: 311, at: 0.3 },
      ],
    },
  ],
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
  // Ghostly reveal: a sine that wavers 440 -> 554 -> 415 -> 494 -> 277 Hz over 1.6 s, and a triangle an
  // octave below that starts 0.05 s later and wavers 220 -> 277 -> 208 -> 247 -> 139 Hz over 1.55 s.
  // It ends at max(0 + 1.6, 0.05 + 1.55) = 1.6 s. The levels hold their peaks until 1.15 s and 1.1 s after
  // each voice starts, so every bend is heard before the fade.
  reveal: [
    {
      type: "sine",
      from: 440,
      to: 277,
      start: 0,
      length: 1.6,
      peak: 0.5,
      attack: 0.15,
      hold: 1.15,
      bends: [
        { hz: 554, at: 0.35 },
        { hz: 415, at: 0.7 },
        { hz: 494, at: 1.05 },
      ],
    },
    {
      type: "triangle",
      from: 220,
      to: 139,
      start: 0.05,
      length: 1.55,
      peak: 0.3,
      attack: 0.2,
      hold: 1.1,
      bends: [
        { hz: 277, at: 0.35 },
        { hz: 208, at: 0.7 },
        { hz: 247, at: 1.05 },
      ],
    },
  ],
  // Opening swell: a low triangle that rises 98 -> 147 Hz over 2.4 s, and a sine that starts at 0.5 s and
  // goes 330 -> 440 (at 0.6 s) -> 370 (at 1.0 s) -> 247 Hz over 1.7 s.
  // It ends at max(0 + 2.4, 0.5 + 1.7) = 2.4 s. The levels hold their peaks until 1.5 s and 1.1 s after
  // each voice starts, then fade.
  opening: [
    { type: "triangle", from: 98, to: 147, start: 0, length: 2.4, peak: 0.5, attack: 0.6, hold: 1.5 },
    {
      type: "sine",
      from: 330,
      to: 247,
      start: 0.5,
      length: 1.7,
      peak: 0.35,
      attack: 0.3,
      hold: 1.1,
      bends: [
        { hz: 440, at: 0.6 },
        { hz: 370, at: 1.0 },
      ],
    },
  ],
};

/** The time at which the last voice of a sound ends, in seconds. */
export const soundLength = (name: SoundName): number =>
  Math.max(...VOICES[name].map((v) => v.start + v.length));

/** One steady sine of the drone. It fades in and then runs until the page closes. */
export interface DroneVoice {
  readonly hz: number;
  /** Peak level from 0 to 1, before the master ceiling. */
  readonly peak: number;
}

/** Seconds the drone takes to fade in. */
export const DRONE_FADE_IN = 3;

/** Three continuous sines: two close pitches that beat slowly, and a quiet one above. */
export const DRONE: readonly DroneVoice[] = [
  { hz: 146.8, peak: 0.1 },
  { hz: 148.2, peak: 0.1 },
  { hz: 220, peak: 0.04 },
];
