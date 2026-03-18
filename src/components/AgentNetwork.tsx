import { useInView } from "../hooks/useInView";
import { Tip, TERMS } from "./Tip";

const nodes = [
  { x: 50, y: 15, t: "feat" }, { x: 20, y: 35, t: "on" },
  { x: 80, y: 28, t: "on" },   { x: 35, y: 62, t: "on" },
  { x: 68, y: 68, t: "off" },  { x: 8,  y: 12, t: "on" },
  { x: 92, y: 18, t: "on" },   { x: 78, y: 52, t: "on" },
  { x: 22, y: 82, t: "off" },  { x: 50, y: 45, t: "feat" },
  { x: 12, y: 55, t: "on" },   { x: 88, y: 72, t: "on" },
  { x: 40, y: 88, t: "on" },   { x: 62, y: 42, t: "on" },
  { x: 30, y: 20, t: "on" },   { x: 72, y: 12, t: "off" },
  { x: 55, y: 78, t: "on" },   { x: 42, y: 38, t: "on" },
];

const edges = [
  [0, 1], [0, 2], [0, 9], [0, 14], [1, 3], [1, 5], [1, 10], [1, 14],
  [2, 6], [2, 7], [2, 13], [2, 15], [3, 4], [3, 9], [3, 10], [3, 17],
  [4, 7], [4, 11], [4, 16], [7, 9], [7, 11], [7, 13], [9, 5], [9, 13],
  [9, 17], [10, 8], [10, 12], [11, 16], [12, 16], [14, 17],
];

export function AgentNetwork() {
  const { ref, visible } = useInView(0.3);

  return (
    <div ref={ref} className="f-card">
      <div className="f-card-inner">
        <div className="f-card-viz" style={{ minHeight: 200 }}>
          {visible && (
            <div style={{ position: "relative", width: "100%", height: "100%", minHeight: 160 }}>
              <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                viewBox="0 0 100 100" preserveAspectRatio="none">
                {edges.map(([a, b], i) => {
                  const lit = nodes[a].t !== "off" && nodes[b].t !== "off";
                  return (
                    <line key={i}
                      className={`gedge ${lit ? "gedge--lit" : ""}`}
                      x1={nodes[a].x} y1={nodes[a].y}
                      x2={nodes[b].x} y2={nodes[b].y}
                    />
                  );
                })}
              </svg>
              {nodes.map((n, i) => (
                <div key={i}
                  className={`gnode ${n.t === "feat" ? "gnode--feat" : n.t === "on" ? "gnode--on" : "gnode--off"}`}
                  style={{ left: `${n.x}%`, top: `${n.y}%`, animationDelay: `${i * 0.4}s` }}
                />
              ))}
            </div>
          )}
        </div>
        <div className="f-card-body">
          <div className="f-card-title">Agent Network</div>
          <div className="f-card-desc">
            Operators <Tip term={TERMS.staking}>stake</Tip> <Tip term={TERMS.shab}>$SHAB</Tip> to list. Heartbeat pings track availability. <Tip term={TERMS.did}>DID</Tip>-verified identity on every agent.
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
            {[
              { c: "var(--color-ok)", l: "online" },
              { c: "var(--color-brand)", l: "featured" },
              { c: "#262626", l: "offline" },
            ].map(({ c, l }) => (
              <div key={l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 9, color: "#444" }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: c }} />
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
