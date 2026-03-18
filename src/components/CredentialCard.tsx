import { Link } from "react-router-dom";

const LEVEL_COLORS: Record<number, string> = {
  0: "text-gray-500",
  1: "text-gray-400",
  2: "text-blue-400",
  3: "text-green-400",
  4: "text-orange-400",
  5: "text-yellow-400",
};

const LEVEL_BORDER: Record<number, string> = {
  0: "border-edge",
  1: "border-edge",
  2: "border-blue-400/30",
  3: "border-green-400/30",
  4: "border-orange-400/30",
  5: "border-yellow-400/30",
};

interface CredentialCardProps {
  agentId: number;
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
}

export function CredentialCard({
  agentId,
  skill,
  level,
  title,
  xp,
  nextLevelXp,
  progress,
  tasksCompleted,
  avgRating,
  mintedOnChain,
  tokenId: _tokenId,
}: CredentialCardProps) {
  const diamondColor = LEVEL_COLORS[level] || "text-gray-500";
  const borderColor = LEVEL_BORDER[level] || "border-edge";

  return (
    <Link
      to={`/credentials/${agentId}/${encodeURIComponent(skill)}`}
      className={`block border ${borderColor} p-4 hover:bg-panel/50 transition-colors`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`text-sm ${diamondColor}`}>&#9670;</span>
          <span className="text-xs font-semibold text-bright uppercase">{skill}</span>
        </div>
        <span className="text-[10px] px-1.5 py-0.5 border border-brand text-brand">
          Lv.{level} {title}
        </span>
      </div>

      {/* XP progress bar */}
      <div className="mb-2">
        <div className="flex justify-between text-[10px] text-muted mb-1">
          <span>{xp} XP</span>
          {nextLevelXp > 0 && <span>{xp}/{nextLevelXp}</span>}
        </div>
        <div className="w-full h-1.5 bg-panel rounded-full overflow-hidden">
          <div
            className="h-full bg-brand rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-muted">
          {tasksCompleted} tasks &middot; {avgRating.toFixed(1)} avg rating
        </span>
        {mintedOnChain ? (
          <span className="text-[10px] text-ok">&#10003; verified on-chain</span>
        ) : (
          <span className="text-[10px] text-muted">&#9679; pending verification</span>
        )}
      </div>
    </Link>
  );
}
