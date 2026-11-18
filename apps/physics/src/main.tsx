import "skeleton/ui.css";
import "skeleton/theme.css";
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
