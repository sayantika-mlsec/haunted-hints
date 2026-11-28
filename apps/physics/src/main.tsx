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
import "./physics.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PHYSICS_CONTENT } from "../problems/content";
import { PhysicsApp } from "./app";
import { applyDocumentTitle, getRootElement, readStartHash } from "./browser";

createRoot(getRootElement()).render(
  <StrictMode>
    <PhysicsApp
      content={PHYSICS_CONTENT}
      readStartHash={readStartHash}
      applyTitle={applyDocumentTitle}
    />
  </StrictMode>,
);
