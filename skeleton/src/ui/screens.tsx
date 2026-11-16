import { PhaseScreen } from "./phase-screen";
import type { PhaseScreenProps } from "./phase-screen";

export type { PhaseScreenProps } from "./phase-screen";
export type CompletedScreenProps = Omit<PhaseScreenProps, "nextDisabled">;

export function PredictScreen(props: PhaseScreenProps) {
  return <PhaseScreen {...props} phase="predict" />;
}

export function ObserveScreen(props: PhaseScreenProps) {
  return <PhaseScreen {...props} phase="observe" />;
}

export function ExplainScreen(props: PhaseScreenProps) {
  return <PhaseScreen {...props} phase="explain" />;
}

export function CompletedScreen(props: CompletedScreenProps) {
  return <PhaseScreen {...props} phase="completed" />;
}
