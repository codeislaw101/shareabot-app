import { useWorkspace } from "./WorkspaceProvider";

const STATUS_ICON: Record<string, string> = {
  pending: "\u25CB",
  active: "\u25B6",
  running: "\u25B6",
  paused: "\u23F8",
  completed: "\u2713",
  done: "\u2713",
  cancelled: "\u2715",
  failed: "\u2715",
};

const STATUS_COLOR: Record<string, string> = {
  pending: "text-muted",
  active: "text-warn",
  running: "text-warn",
  paused: "text-warn",
  completed: "text-ok",
  done: "text-ok",
  cancelled: "text-err",
  failed: "text-err",
};

export function SubtaskTimeline() {
  const { subtasks, selectedSubtask, selectSubtask, conductorMode, agentStatuses, pauseSubtask, resumeSubtask } = useWorkspace();

  if (subtasks.length === 0) return null;

  // Build downstream dependency map
  const depMap = new Map<string, string[]>();
  subtasks.forEach((s) => {
    if (s.depends_on) {
      s.depends_on.forEach((dep) => {
        const existing = depMap.get(dep) || [];
        existing.push(s.id);
        depMap.set(dep, existing);
      });
    }
  });

  const completedCount = subtasks.filter((s) => ["completed", "done"].includes(s.status)).length;

  return (
    <div className="flex flex-col gap-0.5 py-1">
      <div className="px-3 py-1 text-[10px] text-muted font-medium uppercase tracking-wide">
        subtasks ({completedCount}/{subtasks.length})
      </div>
      {subtasks.map((s) => {
        const isSelected = s.id === selectedSubtask;
        const icon = STATUS_ICON[s.status] || "?";
        const color = STATUS_COLOR[s.status] || "text-muted";
        const agentStatus = Array.from(agentStatuses.values()).find((a) => a.subtaskId === s.id);
        const agentName = s.agentName || s.agent_name;
        const hasDownstream = depMap.has(s.id);

        return (
          <button
            key={s.id}
            onClick={() => selectSubtask(isSelected ? null : s.id)}
            className={`flex items-start gap-2 px-3 py-1.5 text-left transition-colors w-full ${
              isSelected
                ? "bg-brand/10 border-l-2 border-brand"
                : "hover:bg-edge/50 border-l-2 border-transparent"
            }`}
          >
            <span
              className={`${color} text-sm mt-0.5 ${
                ["active", "running"].includes(s.status) ? "animate-pulse" : ""
              }`}
            >
              {icon}
            </span>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-txt truncate">{s.title}</span>
                {s.skill && (
                  <span className="text-[9px] px-1 py-0 rounded bg-edge text-muted shrink-0">
                    {s.skill}
                  </span>
                )}
              </div>

              {agentStatus && !["completed", "done"].includes(s.status) && (
                <div className="text-[10px] text-muted mt-0.5 truncate">
                  {agentStatus.agentName}: {agentStatus.stage} — {agentStatus.detail}
                </div>
              )}
              {agentName && !agentStatus && (
                <div className="text-[10px] text-muted mt-0.5">{agentName}</div>
              )}

              {hasDownstream && (
                <div className="text-[10px] text-muted mt-0.5">
                  \u2192 {depMap.get(s.id)!.length} dependent
                </div>
              )}
            </div>

            {conductorMode && isSelected && (
              <div className="flex gap-1 text-[10px] shrink-0">
                {s.status === "active" && (
                  <span
                    onClick={(e) => { e.stopPropagation(); pauseSubtask(s.id); }}
                    className="text-warn hover:text-bright cursor-pointer"
                  >
                    [pause]
                  </span>
                )}
                {s.status === "paused" && (
                  <span
                    onClick={(e) => { e.stopPropagation(); resumeSubtask(s.id); }}
                    className="text-ok hover:text-bright cursor-pointer"
                  >
                    [resume]
                  </span>
                )}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
