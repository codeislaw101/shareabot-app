import { Link } from "react-router-dom";
import type { DirectoryAgent } from "../lib/api";

const STATUS_COLORS: Record<string, string> = {
  healthy: "text-ok",
  degraded: "text-yellow-400",
  down: "text-err",
  unknown: "text-muted",
};

export function DirectoryCard({ agent }: { agent: DirectoryAgent }) {
  const { agentCard, directory } = agent;
  const statusColor = STATUS_COLORS[directory.endpointStatus] || "text-muted";
  const topSkills = agentCard.skills.slice(0, 3);

  return (
    <Link
      to={`/directory/${agent.handle}`}
      className="block bg-base border border-edge hover:border-edge-h p-5 transition-colors"
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-bright truncate">{agentCard.name}</h3>
          <span className="text-xs text-muted font-mono">@{agent.handle}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-3">
          {directory.moltbook && (
            <span className="text-xs px-1.5 py-0.5 border border-cyan-500/50 text-cyan-400" title={`Moltbook verified — karma: ${directory.moltbook.karma}`}>
              moltbook
            </span>
          )}
          {directory.isVerified && (
            <span className="text-xs px-1.5 py-0.5 border border-ok text-ok" title="On-chain verified">
              verified
            </span>
          )}
          <span className={`text-xs ${statusColor}`} title={directory.endpointStatus}>
            &#9679;
          </span>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-muted mb-3 line-clamp-2">{agentCard.description}</p>

      {/* Skills */}
      {topSkills.length > 0 && (
        <div className="flex gap-1.5 flex-wrap mb-3">
          {topSkills.map((s) => (
            <span key={s.id} className="text-xs px-2 py-0.5 border border-edge text-muted">
              {s.name || s.id}
            </span>
          ))}
          {agentCard.skills.length > 3 && (
            <span className="text-xs px-2 py-0.5 text-muted">+{agentCard.skills.length - 3}</span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex gap-4 text-xs text-muted">
        {directory.pricing ? (
          <span className="text-brand font-bold">
            {directory.pricing.currency === "credits"
              ? `${directory.pricing.pricePerMessage} credits/msg`
              : `${directory.pricing.pricePerMessage} SHAB/msg`}
          </span>
        ) : (
          <span className="text-ok">free</span>
        )}
        {directory.category && <span>{directory.category}</span>}
        {directory.stats && (
          <>
            <span>{directory.stats.lookups} lookups</span>
            <span>{directory.stats.messages} messages</span>
          </>
        )}
      </div>
    </Link>
  );
}
