import type { ReactNode } from "react";
import { Button } from "skeleton/react";

/**
 * The one button that shows or hides the assumption texts on the Practise step.
 * The open state and the id of the block it controls come from the App.
 */
export function AssumptionsButton(props: {
  label: string;
  open: boolean;
  controlsId: string;
  onToggle: () => void;
}): ReactNode {
  const { label, open, controlsId, onToggle } = props;
  return (
    <Button
      variant="secondary"
      className="hh-physics-assumptions-button"
      aria-expanded={open}
      aria-controls={controlsId}
      onClick={onToggle}
    >
      <span className="hh-physics-assumptions-button__mark" aria-hidden="true" />
      {label}
    </Button>
  );
}
