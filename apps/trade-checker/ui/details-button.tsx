import { useId, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "skeleton/react";

export interface DetailsButtonProps {
  /** The visible name, with the count already in it. */
  readonly label: string;
  readonly open: boolean;
  /** The id of the block this button opens and closes. */
  readonly controls: string;
  readonly onToggle: () => void;
}

/** The button of a Details pair. It is a native button built on the shared Button. */
export function DetailsButton({ label, open, controls, onToggle }: DetailsButtonProps): ReactNode {
  return (
    <Button variant="secondary" className="trade-details-button" aria-expanded={open} aria-controls={controls} onClick={onToggle}>
      {label}
      <span className="trade-details-arrow" aria-hidden="true" />
    </Button>
  );
}

export interface DetailsBlockProps {
  readonly id: string;
  readonly open: boolean;
  readonly children: ReactNode;
}

/**
 * The block of a Details pair. A closed block stays in the document with the
 * `hidden` attribute, so its text is out of the visible page and is there again
 * as soon as the button opens it.
 */
export function DetailsBlock({ id, open, children }: DetailsBlockProps): ReactNode {
  return (
    <div id={id} className="trade-details-block" hidden={!open}>
      {children}
    </div>
  );
}

/** Button and block side by side, closed on load. */
export function Details({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactNode {
  const [open, setOpen] = useState(false);
  const blockId = useId();
  return (
    <div className="trade-details">
      <DetailsButton
        label={label}
        open={open}
        controls={blockId}
        onToggle={() => {
          setOpen((was) => !was);
        }}
      />
      <DetailsBlock id={blockId} open={open}>
        {children}
      </DetailsBlock>
    </div>
  );
}
