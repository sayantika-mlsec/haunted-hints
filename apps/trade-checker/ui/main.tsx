import "skeleton/ui.css";
import "skeleton/theme.css";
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
