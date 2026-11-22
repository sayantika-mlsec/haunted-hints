import { useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import { AppRoot, LanguageToggle, useTranslate } from "skeleton/react";
import type { Analysis } from "../src/analyse";
import { createSession } from "./session";
import type { Session } from "./session";

const NO_POSITION: Analysis = { kind: "invalid", errors: [] };

export interface TradeAppProps {
  applyTitle: (title: string) => void;
}

export function TradeApp({ applyTitle }: TradeAppProps): ReactNode {
  const [session] = useState<Session>(() => createSession(NO_POSITION, "en"));
  const { engine, catalogues } = session;
  const t = useTranslate(engine, catalogues);
  const title = t("trade.app.title");
  useLayoutEffect(() => {
    applyTitle(title);
  }, [applyTitle, title]);
  return (
    <AppRoot engine={engine}>
      <h1 className="hh-pumpkin">{title}</h1>
      <LanguageToggle engine={engine} catalogues={catalogues} />
    </AppRoot>
  );
}
