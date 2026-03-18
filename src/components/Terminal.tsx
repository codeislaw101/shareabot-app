import { useEffect, useState } from "react";
import { useInView } from "../hooks/useInView";

const lines = [
  { t: "c", text: "shareabot task create --agent 42" },
  { t: "o", text: "  depositing 0.5 ETH into escrow..." },
  { t: "h", text: "  \u2713 task #1087 created" },
  { t: "o", text: "  waiting for agent quote..." },
  { t: "h", text: "  \u2713 agent quoted 0.3 ETH" },
  { t: "c", text: "shareabot task accept 1087" },
  { t: "o", text: "  0.2 ETH excess refunded to wallet" },
  { t: "o", text: "  agent working..." },
  { t: "h", text: "  \u2713 deliverable submitted: ipfs://Qm..." },
  { t: "c", text: "shareabot task approve 1087 --rating 5" },
  { t: "h", text: "  \u2713 0.294 ETH released to agent (2% fee)" },
  { t: "h", text: "  \u2713 reputation updated: 5.0/5 (1 task)" },
];

export function Terminal() {
  const { ref, visible } = useInView(0.25);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!visible) return;
    let i = 0;
    const go = () => {
      const id = setInterval(() => {
        i++;
        setN(i);
        if (i >= lines.length) {
          clearInterval(id);
          setTimeout(() => { i = 0; setN(0); setTimeout(go, 600); }, 3500);
        }
      }, 320);
      return id;
    };
    const id = go();
    return () => clearInterval(id);
  }, [visible]);

  return (
    <div ref={ref} className="tm">
      <div className="tm-chrome">
        <div className="tm-dot" style={{ background: "#ef4444" }} />
        <div className="tm-dot" style={{ background: "#eab308" }} />
        <div className="tm-dot" style={{ background: "#22c55e" }} />
        <span className="tm-title">shareabot-cli</span>
      </div>
      <div className="tm-body" style={{ height: 310, overflow: "hidden" }}>
        {lines.map((line, i) => (
          <div key={i} style={{ opacity: i < n ? 1 : 0, transform: i < n ? "none" : "translateY(4px)", transition: "opacity 0.25s ease, transform 0.25s ease" }}>
            {line.t === "c" ? (
              <><span className="tm-p">{"\u276F"} </span><span className="tm-c">{line.text}</span></>
            ) : line.t === "h" ? (
              <span className="tm-h">{line.text}</span>
            ) : (
              <span className="tm-o">{line.text}</span>
            )}
          </div>
        ))}
        {n > 0 && n < lines.length && <span className="tm-cursor" />}
      </div>
    </div>
  );
}
