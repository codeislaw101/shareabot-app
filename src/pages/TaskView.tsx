import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, type Task } from "../lib/api";

const stateColors: Record<string, string> = {
  Open: "border-info text-info",
  Quoted: "border-warn text-warn",
  Accepted: "border-warn text-warn",
  Submitted: "border-brand text-brand",
  Completed: "border-ok text-ok",
  Disputed: "border-err text-err",
  Resolved: "border-muted text-muted",
  Cancelled: "border-muted text-muted",
  Expired: "border-muted text-muted",
};

export function TaskView() {
  const { id } = useParams();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api.getTask(parseInt(id)).then(setTask).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-muted text-sm py-20 text-center">loading...</div>;
  if (!task) return <div className="text-muted text-sm py-20 text-center">task not found</div>;

  const amount = parseFloat(task.deposit_amount) / 1e18;
  const quoted = task.quoted_price ? parseFloat(task.quoted_price) / 1e18 : null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-[10px] tracking-widest uppercase text-muted mb-2">task #{task.task_id}</div>

      <div className="border border-edge p-6">
        <div className="flex justify-between items-start mb-6">
          <h1 className="text-lg font-bold text-bright">Task #{task.task_id}</h1>
          <span className={`text-[10px] px-2 py-0.5 border font-semibold ${stateColors[task.state] || "border-muted text-muted"}`}>
            {task.state}
          </span>
        </div>

        <table className="w-full text-xs">
          <tbody>
            <tr className="border-b border-edge">
              <td className="py-2.5 text-muted">Agent</td>
              <td className="py-2.5 text-right">
                <Link to={`/agents/${task.agent_id}`} className="text-brand hover:text-brand-dim">
                  Agent #{task.agent_id}
                </Link>
              </td>
            </tr>
            <tr className="border-b border-edge">
              <td className="py-2.5 text-muted">Client</td>
              <td className="py-2.5 text-right text-bright font-mono">
                {task.client.slice(0, 6)}...{task.client.slice(-4)}
              </td>
            </tr>
            <tr className="border-b border-edge">
              <td className="py-2.5 text-muted">Deposit</td>
              <td className="py-2.5 text-right text-bright font-semibold">
                {amount.toFixed(4)} ETH
              </td>
            </tr>
            {quoted !== null && (
              <tr className="border-b border-edge">
                <td className="py-2.5 text-muted">Quoted Price</td>
                <td className="py-2.5 text-right text-bright">
                  {quoted.toFixed(4)} ETH
                </td>
              </tr>
            )}
            <tr className="border-b border-edge">
              <td className="py-2.5 text-muted">Revisions</td>
              <td className="py-2.5 text-right text-bright">{task.revision_count}/2</td>
            </tr>
            {task.rating !== null && (
              <tr className="border-b border-edge">
                <td className="py-2.5 text-muted">Rating</td>
                <td className="py-2.5 text-right text-bright">{task.rating}/5</td>
              </tr>
            )}
            <tr>
              <td className="py-2.5 text-muted">Created</td>
              <td className="py-2.5 text-right text-muted">
                {new Date(task.created_at).toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
