import { createSoundModule } from "./sound-module";

export { createSoundModule, GAIN_CEILING } from "./sound-module";
export type { AudioContextFactory, AudioContextLike, SoundModule } from "./sound-module";

// One shared module for the apps. It builds nothing until a sound is played.
const shared = createSoundModule();

export const playWrong = (): void => shared.playWrong();
export const playCorrect = (): void => shared.playCorrect();
export const playSolved = (): void => shared.playSolved();
export const playWarning = (): void => shared.playWarning();
export const playReveal = (): void => shared.playReveal();
export const playOpening = (): void => shared.playOpening();
export const startDrone = (): void => shared.startDrone();
export const setHidden = (hidden: boolean): void => shared.setHidden(hidden);
export const setMuted = (muted: boolean): void => shared.setMuted(muted);
export const isMuted = (): boolean => shared.isMuted();

// Only the parts of the browser that startAmbience uses, so this file needs no DOM types.
interface Target {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}
interface HostObjects {
  window?: Target;
  document?: Target & { hidden?: boolean };
}

/**
 * Starts the ambience for the page. The first click anywhere plays the opening swell and starts the
 * drone, once. The click listener is on `window` in the bubble phase, so a Mute_Button's own click runs
 * first. Hiding the page silences the module, and showing it again restores the sound.
 * Returns a function that removes both listeners. Does nothing where `window` or `document` is missing.
 */
export function startAmbience(): () => void {
  const host = globalThis as unknown as HostObjects;
  const win = host.window;
  const doc = host.document;
  if (win === undefined || doc === undefined) return () => undefined;

  const onClick = (): void => {
    win.removeEventListener("click", onClick);
    playOpening();
    startDrone();
  };
  const onVisibility = (): void => setHidden(doc.hidden === true);

  win.addEventListener("click", onClick);
  doc.addEventListener("visibilitychange", onVisibility);
  return () => {
    win.removeEventListener("click", onClick);
    doc.removeEventListener("visibilitychange", onVisibility);
  };
}
