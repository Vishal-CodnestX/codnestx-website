import React from "react";
import ReactDOM from "react-dom/client";
import { ExitIntentPopup } from "./components/ExitIntentPopup";
import { ContactAuditModal } from "./components/ContactAuditModal";
import { initContactModalTriggers } from "./lib/contactModal";
import "./styles/exit-intent.css";

initContactModalTriggers();

const mountEl = document.getElementById("cx-exit-intent-root");
if (mountEl) {
  ReactDOM.createRoot(mountEl).render(
    <React.StrictMode>
      <ExitIntentPopup />
      <ContactAuditModal />
    </React.StrictMode>
  );
}
