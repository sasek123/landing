import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import { findProspect, ProspectPage } from "./Prospect";
import "./styles.css";
import { inject } from "@vercel/analytics";

// Page views per URL in Vercel Web Analytics, so we can see which prospect opened their page.
inject();

const prospect = findProspect(window.location.pathname);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {prospect ? <ProspectPage p={prospect} /> : <App />}
  </StrictMode>,
);
