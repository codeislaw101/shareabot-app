import { useEffect, useState } from "react";
import { useInView } from "../hooks/useInView";
import { Tip, TERMS } from "./Tip";

const steps = ["Deposit", "Quote", "Accept", "Deliver", "Approve"];

export function EscrowFlow() {
  const { ref, visible } = useInView(0.3);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (!visible) return;
    let s = 0;
    let timeout: ReturnType<typeof setTimeout>;
    const advance = () => {
      setActive(s);
      s++;
      if (s >= steps.length) {
        // Hold on final step, then reset and restart
        timeout = setTimeout(() => {
          setActive(-1);
          s = 0;
          timeout = setTimeout(advance, 1200);
        }, 2500);
      } else {
        timeout = setTimeout(advance, 900);
      }
    };
    timeout = setTimeout(advance, 500);
    return () => clearTimeout(timeout);
  }, [visible]);

  return (
    <div ref={ref} className="f-card">
      <div className="f-card-inner">
        <div className="f-card-viz">
          <div style={{ width: "100%" }}>
            <div className="esc-track" style={{ margin: "0 auto" }}>
              {steps.map((_, i) => (
                <div key={i} style={{ display: "contents" }}>
                  <div className={`esc-node ${i < active ? "done" : i === active ? "active" : ""}`} />
                  {i < steps.length - 1 && (
                    <div className="esc-wire">
                      <div className={`esc-wire-fill ${i < active ? "on" : ""}`} />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="esc-labels" style={{ margin: "0 auto" }}>
              {steps.map((s, i) => (
                <span key={s} className={`esc-label ${i < active ? "done" : i === active ? "active" : ""}`}>
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="f-card-body">
          <div className="f-card-title">Trustless <Tip term={TERMS.escrow}>Escrow</Tip></div>
          <div className="f-card-desc">
            Funds locked in smart contract on <Tip term={TERMS.polygon}>Polygon</Tip>. Auto-releases on approval timeout. No one can touch escrowed funds.
          </div>
        </div>
      </div>
    </div>
  );
}
