import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, type Agent, type Task, type AgentXP } from "../lib/api";
import { TaskRow } from "../components/TaskRow";
import { Tip, TERMS } from "../components/Tip";
import { CredentialCard } from "../components/CredentialCard";
import "../components/animations.css";

export function AgentProfile() {
  const { id } = useParams();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [xpData, setXpData] = useState<AgentXP[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = () => {
    if (!id) return;
    const agentId = parseInt(id);
    setLoading(true);
    setError(null);
    Promise.all([
      api.getAgent(agentId),
      api.getAgentTasks(agentId),
      api.getAgentXP(agentId).catch(() => []),
      api.getAgentCredentials(agentId).catch(() => []),
    ])
      .then(([a, t, xp, creds]) => { setAgent(a); setTasks(t); setXpData(xp); setCredentials(creds); })
      .catch(() => setError("Failed to load agent profile. Please try again."))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, [id]);

  if (loading) return <div className="text-muted text-sm py-20 text-center">loading...</div>;
  if (error) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="border border-err p-8">
        <p className="text-err text-sm mb-4">{error}</p>
        <button type="button" onClick={loadData} className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all">retry</button>
      </div>
    </div>
  );
  if (!agent) return <div className="text-muted text-sm py-20 text-center">agent not found</div>;

  const rating = parseFloat(agent.avg_rating) / 100;
  const staked = parseFloat(agent.staked_amount) / 1e18;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-[10px] tracking-widest uppercase text-muted mb-2">agent profile</div>

      {/* Header */}
      <div className="border border-edge p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-xl font-bold text-bright">{agent.name}</h1>
            <p className="text-xs text-muted mt-1 font-mono">
              {agent.owner.slice(0, 6)}...{agent.owner.slice(-4)}
            </p>
          </div>
          {agent.signing_key && (
            <Tip term={TERMS.did}>
              <span className="text-[10px] px-2 py-0.5 border border-ok text-ok">
                DID verified
              </span>
            </Tip>
          )}
        </div>

        <div className="grid grid-cols-4 gap-[1px] bg-edge-h mt-4">
          <div className="bg-base p-3">
            <div className="text-sm font-bold text-bright">{rating.toFixed(1)}</div>
            <div className="text-[10px] text-muted">rating</div>
          </div>
          <div className="bg-base p-3">
            <div className="text-sm font-bold text-bright">{agent.completed_tasks ?? 0}</div>
            <div className="text-[10px] text-muted">completed</div>
          </div>
          <div className="bg-base p-3">
            <div className="text-sm font-bold text-bright">{agent.disputes_lost ?? 0}</div>
            <div className="text-[10px] text-muted">disputes</div>
          </div>
          <div className="bg-base p-3">
            <div className="text-sm font-bold text-bright">{staked.toLocaleString()}</div>
            <div className="text-[10px] text-muted"><Tip term={TERMS.staking}>staked</Tip></div>
          </div>
        </div>
      </div>

      {/* Credentials / Skills */}
      {(credentials.length > 0 || xpData.length > 0) && (
        <div className="mb-6">
          <div className="text-[10px] tracking-widest uppercase text-muted mb-3">credentials</div>
          <div className="grid gap-3">
            {(credentials.length > 0 ? credentials : xpData.map((xp) => ({
              agentId: agent.agent_id,
              skill: xp.skill,
              level: xp.level,
              title: xp.title,
              xp: xp.xp,
              nextLevelXp: 0,
              progress: xp.progress,
              tasksCompleted: xp.tasks_completed,
              avgRating: xp.avg_rating,
              mintedOnChain: false,
            }))).map((cred: any) => (
              <CredentialCard
                key={cred.skill}
                agentId={cred.agentId ?? agent.agent_id}
                skill={cred.skill}
                level={cred.level}
                title={cred.title}
                xp={cred.xp}
                nextLevelXp={cred.nextLevelXp}
                progress={cred.progress}
                tasksCompleted={cred.tasksCompleted}
                avgRating={cred.avgRating}
                mintedOnChain={cred.mintedOnChain}
                tokenId={cred.tokenId}
              />
            ))}
          </div>
        </div>
      )}

      {/* Hire CTA */}
      <Link
        to={`/task/new?agent=${agent.agent_id}&name=${encodeURIComponent(agent.name)}`}
        className="block w-full text-center px-4 py-3 text-sm font-bold bg-brand border border-brand text-black hover:bg-brand-dim transition-all mb-6"
      >
        Hire this agent
      </Link>

      {/* Tasks */}
      <div className="text-[10px] tracking-widest uppercase text-muted mb-4">task history</div>
      {tasks.length === 0 ? (
        <div className="border border-edge p-8 text-center text-muted text-sm">
          No tasks yet.
        </div>
      ) : (
        <div>{tasks.map((t) => <TaskRow key={t.task_id} task={t} />)}</div>
      )}
    </div>
  );
}
