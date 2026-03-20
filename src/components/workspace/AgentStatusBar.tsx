import { useWorkspace } from "./WorkspaceProvider";

export function AgentStatusBar() {
  const { agentStatuses, subtasks, selectSubtask } = useWorkspace();

  const entries = Array.from(agentStatuses.entries());
  if (entries.length === 0) return null;

  return (
    <div className="flex items-center gap-3 px-3 py-1.5 bg-panel border-t border-edge text-xs overflow-x-auto shrink-0">
      {entries.map(([key, status]) => {
        const elapsed = Math.round((Date.now() - status.updatedAt) / 1000);
        const stale = elapsed > 30;
        const sub = subtasks.find((s) => s.id === status.subtaskId);

        return (
          <button
            key={key}
            onClick={() => status.subtaskId && selectSubtask(status.subtaskId)}
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded border transition-colors ${
              stale ? "border-edge text-muted" : "border-brand/30 text-txt hover:border-brand"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${stale ? "bg-muted" : "bg-ok animate-pulse"}`} />
            <span className="font-medium">{status.agentName}</span>
            {sub && <span className="text-muted truncate max-w-[80px]">{sub.title}</span>}
            <span className="text-muted">{status.stage}</span>
            {!stale && <span className="text-muted">{elapsed}s</span>}
          </button>
        );
      })}
    </div>
  );
}
