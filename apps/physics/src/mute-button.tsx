import { useState } from "react";
import type { ReactNode } from "react";
import { Button } from "skeleton/react";
import { isMuted, setMuted } from "skeleton/tones";
import { KEYS } from "./keys";

// Icons for the two states. Only the icon changes: the label is the same in both states.
const ICON_MUTED = "\u{1F507}";
const ICON_ON = "\u{1F50A}";

export interface MuteButtonProps {
  readonly t: (key: string) => string;
}

/**
 * The Mute_Button. The state lives in the sound module, in memory only, and starts unmuted.
 * aria-pressed is true while the sounds are muted.
 */
export function MuteButton({ t }: MuteButtonProps): ReactNode {
  const [muted, setMutedState] = useState<boolean>(isMuted);
  return (
    <Button
      variant="secondary"
      className="hh-physics-mute-button"
      aria-pressed={muted}
      onClick={() => {
        const next = !muted;
        setMuted(next);
        setMutedState(next);
      }}
    >
      <span className="hh-physics-mute-button__icon" aria-hidden="true">
        {muted ? ICON_MUTED : ICON_ON}
      </span>
      {t(KEYS.mute.label)}
    </Button>
  );
}
