export const ICON_CHECK = "\u2713";
export const ICON_CORRECT = "\u2714";

export function Icon({ glyph }: { glyph: string }) {
  return (
    <span className="hh-icon" aria-hidden="true">
      {glyph}
    </span>
  );
}
