import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import type { Task } from "../lib/api";

const stateColors: Record<string, string> = {
  Open: "text-info",
  Quoted: "text-warn",
  Accepted: "text-warn",
  Submitted: "text-brand",
  Completed: "text-ok",
  Disputed: "text-err",
  Resolved: "text-muted",
  Cancelled: "text-muted",
  Expired: "text-muted",
};

interface TaskRowProps {
  task: Task;
  onApprove?: (taskId: number) => void;
  onDispute?: (taskId: number) => void;
}

export function TaskRow({ task, onApprove, onDispute }: TaskRowProps) {
  const amount = parseFloat(task.deposit_amount) / 1e18;
  const date = new Date(task.created_at).toLocaleDateString();
  const [description, setDescription] = useState<string | null>(null);

  // Try to load description from metadata_uri
  useEffect(() => {
    if (!task.metadata_uri) return;
    // Only fetch if it looks like a URL
    if (task.metadata_uri.startsWith("http") || task.metadata_uri.startsWith("ipfs")) {
      const url = task.metadata_uri.startsWith("ipfs://")
        ? task.metadata_uri.replace("ipfs://", "https://ipfs.io/ipfs/")
        : task.metadata_uri;
      fetch(url)
        .then((r) => r.json())
        .then((data) => {
          if (data.description) setDescription(data.description);
          else if (data.name) setDescription(data.name);
        })
        .catch(() => {});
    } else {
      // Treat as plain text description
      setDescription(task.metadata_uri);
    }
  }, [task.metadata_uri]);

  const isSubmitted = task.state === "Submitted";

  return (
    <div className="border-b border-edge hover:bg-panel transition-colors px-2 py-3">
      <Link
        to={`/tasks/${task.task_id}`}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-4">
          <span className="text-xs text-muted w-8">#{task.task_id}</span>
          <span className={`text-xs font-semibold ${stateColors[task.state] || "text-muted"}`}>
            {task.state}
          </span>
        </div>
        <div className="flex items-center gap-6 text-xs">
          <span className="text-muted">{date}</span>
          <span className="text-bright font-semibold w-20 text-right">
            {amount.toFixed(4)} ETH
          </span>
        </div>
      </Link>
      {description && (
        <div className="mt-1.5 ml-12 text-[11px] text-muted leading-relaxed truncate max-w-md">
          {description}
        </div>
      )}
      {isSubmitted && (onApprove || onDispute) && (
        <div className="mt-2 ml-12 flex gap-2">
          {onApprove && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onApprove(task.task_id);
              }}
              className="px-3 py-1 text-[10px] font-semibold bg-ok/20 border border-ok text-ok hover:bg-ok/30 transition-all"
            >
              approve
            </button>
          )}
          {onDispute && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onDispute(task.task_id);
              }}
              className="px-3 py-1 text-[10px] font-semibold bg-err/20 border border-err text-err hover:bg-err/30 transition-all"
            >
              dispute
            </button>
          )}
        </div>
      )}
    </div>
  );
}
