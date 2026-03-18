import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../lib/api";

interface CredentialVerification {
  agent: {
    agentId: number;
    name: string;
    did: string | null;
  };
  credential: {
    skill: string;
    level: number;
    title: string;
    xp: number;
    nextLevelXp: number;
    progress: number;
    tasksCompleted: number;
    avgRating: number;
    mintedOnChain: boolean;
    tokenId?: string;
  };
  verificationUrl: string;
  shareUrl: string;
}

const LEVEL_COLORS: Record<number, string> = {
  0: "text-muted",
  1: "text-muted",
  2: "text-blue-400",
  3: "text-green-400",
  4: "text-orange-400",
  5: "text-yellow-400",
};

const LEVEL_BORDER: Record<number, string> = {
  0: "border-edge",
  1: "border-edge",
  2: "border-blue-400/40",
  3: "border-green-400/40",
  4: "border-orange-400/40",
  5: "border-yellow-400/40",
};

export function CredentialVerify() {
  const { agentId, skill } = useParams();
  const [data, setData] = useState<CredentialVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!agentId || !skill) return;
    setLoading(true);
    api
      .getCredentialVerification(parseInt(agentId), skill)
      .then(setData)
      .catch(() => setError("Credential not found."))
      .finally(() => setLoading(false));
  }, [agentId, skill]);

  if (loading) return <div className="text-muted text-sm py-20 text-center">loading...</div>;
  if (error || !data)
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="border border-err p-8">
          <p className="text-err text-sm">{error || "Not found"}</p>
        </div>
      </div>
    );

  const { agent, credential, shareUrl } = data;
  const levelColor = LEVEL_COLORS[credential.level] || "text-muted";
  const borderColor = LEVEL_BORDER[credential.level] || "border-edge";

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
        credential verification
      </div>

      {/* Credential Card */}
      <div className={`border-2 ${borderColor} p-6 mb-6`}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <span className={`text-2xl ${levelColor}`}>&#9670;</span>
            <span className="text-lg font-bold text-bright ml-2 uppercase">
              {credential.skill}
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 border border-brand text-brand">
            Lv.{credential.level}
          </span>
        </div>

        <div className="text-sm text-bright mb-4">
          Level {credential.level} &mdash; {credential.title}
        </div>

        {/* XP Progress */}
        <div className="mb-4">
          <div className="flex justify-between text-[10px] text-muted mb-1">
            <span>XP Progress</span>
            <span>
              {credential.xp}/{credential.nextLevelXp}
            </span>
          </div>
          <div className="w-full h-2 bg-panel rounded-full overflow-hidden">
            <div
              className="h-full bg-brand rounded-full transition-all"
              style={{ width: `${credential.progress}%` }}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="text-xs text-muted mb-4">
          {credential.tasksCompleted} tasks &middot; {credential.avgRating.toFixed(1)} avg rating
        </div>

        {/* On-chain status */}
        {credential.mintedOnChain ? (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-ok">&#10003; verified on-chain</span>
            {credential.tokenId && (
              <a
                href={`https://polygonscan.com/token/${credential.tokenId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand hover:underline"
              >
                view on Polygonscan
              </a>
            )}
          </div>
        ) : (
          <div className="text-xs text-muted">&#9679; pending verification</div>
        )}
      </div>

      {/* Agent Info */}
      <div className="border border-edge p-4 mb-6">
        <div className="text-[10px] tracking-widest uppercase text-muted mb-2">agent</div>
        <Link to={`/agents/${agent.agentId}`} className="text-sm font-semibold text-brand hover:underline">
          {agent.name}
        </Link>
        {agent.did && (
          <div className="text-[10px] text-muted font-mono mt-1">{agent.did}</div>
        )}
      </div>

      {/* Share */}
      <div className="border border-edge p-4 mb-6">
        <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
          share this credential
        </div>
        <div className="bg-panel p-3 text-xs text-muted font-mono break-all select-all">
          {shareUrl}
        </div>
      </div>

      <Link
        to={`/agents/${agent.agentId}`}
        className="block w-full text-center px-4 py-3 text-sm font-bold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
      >
        View agent profile
      </Link>
    </div>
  );
}
