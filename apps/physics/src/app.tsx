import { useEffect, useId, useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Language } from "skeleton";
import {
  AppRoot,
  Button,
  CompletedScreen,
  ExplainScreen,
  LanguageToggle,
  ObserveScreen,
  PredictScreen,
  PractisePanel,
  Shell,
  useLessonEngine,
  useTranslate,
} from "skeleton/react";
import { startAmbience } from "skeleton/tones";
import { scrollIdIntoView } from "./browser";
import { createEngineOrThrow } from "./catalogues";
import type { PhysicsContent, Session } from "./content-types";
import { ObserveSlot } from "./explore/observe-slot";
import { PredictSlot } from "./explore/predict-slot";
import { KEYS } from "./keys";
import { MuteButton } from "./mute-button";
import { LessonSwitch } from "./header/lesson-switch";
import { PhysicsHeader, physicsSubtitle } from "./header/physics-header";
import { AssumptionsButton } from "./stage/assumptions-button";
import { ExploreCircuit } from "./stage/explore-circuit";
import { HintNote, hintHeadingText } from "./stage/hint-note";
import { ProblemCounter } from "./stage/problem-counter";
import { Stage } from "./stage/stage";
import { startLessonId } from "./start-hash";
import type { LessonId } from "./start-hash";
import { useSound } from "./use-sound";

export interface PhysicsAppProps {
  content: PhysicsContent;
  readStartHash: () => string;
  applyTitle: (title: string) => void;
}

function createSession(content: PhysicsContent, slot: LessonId, language: Language): Session {
  const lesson = content.lessons[slot];
  return { slot, lesson, engine: createEngineOrThrow(lesson, content.catalogues, language) };
}

export function PhysicsApp({ content, readStartHash, applyTitle }: PhysicsAppProps): ReactNode {
  const [session, setSession] = useState<Session>(() =>
    createSession(content, startLessonId(readStartHash()), "en"),
  );
  const [prediction, setPrediction] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const assumptionsId = useId();
  const { slot, lesson, engine } = session;
  const t = useTranslate(engine, content.catalogues);
  const engineState = useLessonEngine(engine).state;
  const phase = engineState.phase;
  useSound(engine);
  // When the Assumptions block goes from closed to open, bring it into view. Focus stays where it is.
  useEffect(() => {
    if (assumptionsOpen) scrollIdIntoView(assumptionsId);
  }, [assumptionsOpen, assumptionsId]);
  // The opening and the drone start once, on the first click. Cleanup removes both listeners.
  useEffect(() => startAmbience(), []);
  const title = t(KEYS.app.title);
  useLayoutEffect(() => {
    applyTitle(title);
  }, [applyTitle, title]);
  const startLesson = (next: LessonId): void => {
    setSession(createSession(content, next, engine.getState().language));
    setPrediction(null);
    setPressed(false);
    setAssumptionsOpen(false);
  };
  return (
    <AppRoot engine={engine}>
      <Shell
        house
        moon
        title={title}
        subtitle={physicsSubtitle(t, slot)}
        nav={<PhysicsHeader engine={engine} catalogues={content.catalogues} lesson={lesson} slot={slot} only="steps" />}
        navLabel={t(KEYS.shell.headerLabel)}
        toggles={
          <>
            <LessonSwitch t={t} slot={slot} onSelect={startLesson} />
            <LanguageToggle engine={engine} catalogues={content.catalogues} />
            <MuteButton t={t} />
          </>
        }
        stageLabel={t(KEYS.shell.stageLabel)}
        cardLabel={t(KEYS.shell.cardLabel)}
        stage={
          <>
      {phase === "practise" ? (
        <div className="hh-physics-assumptions">
          <AssumptionsButton
            label={t(KEYS.assumptions.button)}
            open={assumptionsOpen}
            controlsId={assumptionsId}
            onToggle={() => setAssumptionsOpen((open) => !open)}
          />
        </div>
      ) : null}
      <ExploreCircuit
        engine={engine}
        catalogues={content.catalogues}
        slot={slot}
        decimalsFor={content.decimalsFor}
        pressed={pressed}
      />
      <Stage
        engine={engine}
        catalogues={content.catalogues}
        lesson={lesson}
        table={content.circuitTable}
        decimalsFor={content.decimalsFor}
      />
          </>
        }
        card={
          <>
      <div className="hh-physics-explore">
          <PredictScreen engine={engine} catalogues={content.catalogues} nextDisabled={prediction === null}>
            {(ctx) => (
              <PredictSlot
                slot={slot}
                data={ctx.data}
                t={t}
                decimalsFor={content.decimalsFor}
                prediction={prediction}
                onPredict={setPrediction}
                showCircuit={false}
              />
            )}
          </PredictScreen>
          <ObserveScreen engine={engine} catalogues={content.catalogues} nextDisabled={!pressed}>
            {(ctx) => (
              <ObserveSlot
                slot={slot}
                data={ctx.data}
                t={t}
                decimalsFor={content.decimalsFor}
                prediction={prediction}
                pressed={pressed}
                onPress={() => setPressed(true)}
                showCircuit={false}
              />
            )}
          </ObserveScreen>
      </div>
      <ExplainScreen engine={engine} catalogues={content.catalogues} />
      {phase === "practise" ? (
        <div className="hh-physics-practise">
          <ProblemCounter engine={engine} catalogues={content.catalogues} lesson={lesson} />
          <PractisePanel
            engine={engine}
            catalogues={content.catalogues}
            lesson={lesson}
            decimalsFor={content.decimalsFor}
            hintHeading={hintHeadingText(t, engineState)}
            assumptionFold={{ open: assumptionsOpen, keepKey: KEYS.assumptions.idealBattery, id: assumptionsId }}
          />
          <HintNote engine={engine} catalogues={content.catalogues} part="timing" />
        </div>
      ) : null}
      <CompletedScreen engine={engine} catalogues={content.catalogues}>
        {slot === "l1" ? <Button onClick={() => startLesson("l2")}>{t(KEYS.completed.startLesson2)}</Button> : null}
      </CompletedScreen>
          </>
        }
      />
    </AppRoot>
  );
}
