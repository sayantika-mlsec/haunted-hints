import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/space-grotesk/latin-700.css";
import "skeleton/ui.css";
import "skeleton/theme.css";
import "skeleton/shell.css";
import "./trade-checker.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { applyDocumentTitle, getRootElement } from "./browser";
import { TradeApp } from "./trade-app";
createRoot(getRootElement()).render(
  <StrictMode>
    <TradeApp applyTitle={applyDocumentTitle} />
  </StrictMode>,
);
