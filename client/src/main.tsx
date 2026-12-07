import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

// NOTE: theme.css is NOT imported here on purpose. Bun.build warns on
// Tailwind v4 at-rules (@theme) and can clash on output names, so the
// stylesheet is compiled separately by the Tailwind CLI
// (scripts/build-client.ts) to dist/theme.css, which index.html links.


const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("missing #root element");
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
