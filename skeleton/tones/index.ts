import { createSoundModule } from "./sound-module";

export { createSoundModule, GAIN_CEILING } from "./sound-module";
export type { AudioContextFactory, AudioContextLike, SoundModule } from "./sound-module";

// One shared module for the apps. It builds nothing until a sound is played.
const shared = createSoundModule();

export const playWrong = (): void => shared.playWrong();
export const playCorrect = (): void => shared.playCorrect();
export const playSolved = (): void => shared.playSolved();
export const playWarning = (): void => shared.playWarning();
export const setMuted = (muted: boolean): void => shared.setMuted(muted);
export const isMuted = (): boolean => shared.isMuted();
