import type { LessonEngine } from "../engine";
import type { Catalogues } from "../types";
import { useLessonEngine, useTranslate } from "../react";
import { Button } from "./button";
import { ICON_CHECK, Icon } from "./icon";

const LANGUAGES = [
  { code: "en", labelKey: "ui.language.en" },
  { code: "bn", labelKey: "ui.language.bn" },
] as const;

export function LanguageToggle({ engine, catalogues }: { engine: LessonEngine; catalogues: Catalogues }) {
  const { state, setLanguage } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  return (
    <div role="group" aria-label={t("ui.language.group")} className="hh-language">
      {LANGUAGES.map(({ code, labelKey }) => {
        const active = state.language === code;
        return (
          <Button
            key={code}
            lang={code}
            variant={active ? "primary" : "secondary"}
            aria-pressed={active}
            className={active ? "hh-language__button hh-language__button--active" : "hh-language__button"}
            onClick={() => {
              setLanguage(code);
            }}
          >
            {active ? <Icon glyph={ICON_CHECK} /> : null}
            <span>{t(labelKey)}</span>
          </Button>
        );
      })}
    </div>
  );
}
