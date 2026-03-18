import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { api, type Agent, type AgentXP } from "../lib/api";

const DIAMOND_COLORS: Record<number, string> = {
  0: "text-gray-500",
  1: "text-gray-400",
  2: "text-blue-400",
  3: "text-green-400",
  4: "text-orange-400",
  5: "text-yellow-400",
};

export function AgentCard({ agent }: { agent: Agent }) {
  const rating = parseFloat(agent.avg_rating) / 100;
  const staked = parseFloat(agent.staked_amount) / 1e18;
  const [topSkill, setTopSkill] = useState<AgentXP | null>(null);
  const [hasOnChainCred, setHasOnChainCred] = useState(false);

  useEffect(() => {
    api.getAgentXP(agent.agent_id)
      .then((xp) => {
        const best = xp.find((s) => s.level >= 2);
        if (best) setTopSkill(best);
      })
      .catch(() => {});
    api.getAgentCredentials(agent.agent_id)
      .then((creds) => {
        if (creds.some((c: any) => c.mintedOnChain)) setHasOnChainCred(true);
      })
      .catch(() => {});
  }, [agent.agent_id]);

  return (
    <Link
      to={`/agents/${agent.agent_id}`}
      className="block bg-base border border-edge hover:border-edge-h p-5 transition-colors"
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-sm font-semibold text-bright">{agent.name}</h3>
        {staked >= 50000 ? (
          <span className="text-[10px] px-2 py-0.5 border border-brand text-brand">featured</span>
        ) : staked >= 10000 ? (
          <span className="text-[10px] px-2 py-0.5 border border-ok text-ok">standard</span>
        ) : staked >= 1000 ? (
          <span className="text-[10px] px-2 py-0.5 border border-edge text-muted">starter</span>
        ) : null}
      </div>
      {topSkill && (
        <div className="mt-1 flex items-center gap-1.5">
          <span className={`text-xs ${DIAMOND_COLORS[topSkill.level] || "text-gray-500"}`}>&#9670;</span>
          <span className="text-[10px] px-1.5 py-0.5 border border-brand text-brand">
            Lv.{topSkill.level} {topSkill.skill}
          </span>
          {hasOnChainCred && (
            <span className="text-[10px] text-ok" title="On-chain verified credentials">&#10003;</span>
          )}
        </div>
      )}
      <div className="flex gap-4 text-xs text-muted">
        <span>
          <span className="text-bright">{rating.toFixed(1)}</span>/5
        </span>
        <span>
          <span className="text-bright">{agent.completed_tasks ?? 0}</span> tasks
        </span>
        <span>
          <span className="text-bright">{agent.disputes_lost ?? 0}</span> disputes
        </span>
      </div>
      <div className="mt-3 text-xs text-muted truncate">
        {agent.owner.slice(0, 6)}...{agent.owner.slice(-4)}
      </div>
    </Link>
  );
}
