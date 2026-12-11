import React, { useEffect } from "react";
import { Reveal, SplitHeading, Stagger, ParallaxImage, CountUp } from "./motion/primitives";
import { CODNESTX_COMPANY, CODNESTX_KPIS } from "./data/codnestxData";
import { ExitIntentPopup } from "./components/ExitIntentPopup";
import { ContactAuditModal } from "./components/ContactAuditModal";
import { initContactModalTriggers } from "./lib/contactModal";

export default function App() {
  const hasDedicatedPopupMount =
    typeof document !== "undefined" &&
    Boolean(document.getElementById("cx-exit-intent-root"));

  useEffect(() => {
    if (!hasDedicatedPopupMount) {
      initContactModalTriggers();
    }
  }, [hasDedicatedPopupMount]);

  return (
    <div className="cx-react-primitives-provider" data-company={CODNESTX_COMPANY.name}>
      <Reveal>
        <SplitHeading lines={["Build Business Systems That", "Scale Without Operational Mess."]} />
      </Reveal>
      <Stagger>
        {CODNESTX_KPIS.filter((k) => typeof k.value === "number").map((k) => (
          <CountUp key={k.id} end={k.value} suffix={k.suffix} decimals={k.id === "sla" ? 1 : 0} />
        ))}
      </Stagger>
      {!hasDedicatedPopupMount && (
        <>
          <ExitIntentPopup />
          <ContactAuditModal />
        </>
      )}
    </div>
  );
}
