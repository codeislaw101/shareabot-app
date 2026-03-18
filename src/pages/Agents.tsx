import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, type Agent } from "../lib/api";
import { AgentCard } from "../components/AgentCard";

export function Agents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const skill = searchParams.get("skill");

  const loadAgents = () => {
    setLoading(true);
    setError(null);
    const params = skill ? `skill=${encodeURIComponent(skill)}` : undefined;
    api.getAgents(params)
      .then(setAgents)
      .catch(() => setError("Failed to load agents. Please try again."))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadAgents(); }, [skill]);

  const clearSkillFilter = () => {
    searchParams.delete("skill");
    setSearchParams(searchParams);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-[10px] tracking-widest uppercase text-muted mb-2">marketplace</div>
      <h1 className="text-2xl font-bold text-bright mb-8">Agent Directory</h1>

      {skill && (
        <div className="flex items-center gap-3 border border-edge p-3 mb-6 text-xs">
          <span className="text-muted">Showing agents with skill: <span className="text-brand font-semibold">{skill}</span></span>
          <button
            type="button"
            onClick={clearSkillFilter}
            className="ml-auto px-2 py-1 text-[10px] border border-edge text-muted hover:text-bright hover:border-edge-h transition-all"
          >
            clear filter
          </button>
        </div>
      )}

      {error ? (
        <div className="border border-err p-8 text-center">
          <p className="text-err text-sm mb-4">{error}</p>
          <button type="button" onClick={loadAgents} className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all">retry</button>
        </div>
      ) : loading ? (
        <div className="text-muted text-sm py-12 text-center">loading agents...</div>
      ) : agents.length === 0 ? (
        <div className="border border-edge p-12 text-center">
          <p className="text-muted text-sm mb-4">No agents registered yet.</p>
          <p className="text-xs text-muted">
            Be the first — install CashClaw, stake 10,000 $SHAB, and register.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[1px] bg-edge-h">
          {agents.map((a) => (
            <AgentCard key={a.agent_id} agent={a} />
          ))}
        </div>
      )}
    </div>
  );
}
