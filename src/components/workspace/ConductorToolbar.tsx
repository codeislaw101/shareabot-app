import { useState } from "react";
import { useWorkspace } from "./WorkspaceProvider";

export function ConductorToolbar() {
  const { conductorMode, toggleConductor, subtasks, selectedSubtask, steerSubtask, pauseSubtask, resumeSubtask } = useWorkspace();
  const [directive, setDirective] = useState("");

  if (!conductorMode) {
    return (
      <button
        onClick={toggleConductor}
        className="px-3 py-1 text-[10px] bg-panel border border-edge rounded hover:border-brand text-muted hover:text-brand transition-colors"
      >
        conductor
      </button>
    );
  }

  const activeCount = subtasks.filter((s) => ["active", "running"].includes(s.status)).length;
  const selected = subtasks.find((s) => s.id === selectedSubtask);

  const handleSteer = async () => {
    if (!directive.trim() || !selectedSubtask) return;
    await steerSubtask(selectedSubtask, directive);
    setDirective("");
  };

  return (
    <div className="flex items-center gap-2 text-xs">
      <button onClick={toggleConductor} className="text-brand font-bold text-[10px]">conductor</button>
      <span className="text-muted">|</span>
      <span className="text-[10px] text-muted">{activeCount} active</span>

      {selected && (
        <>
          <span className="text-muted">|</span>
          <span className="text-[10px] text-txt truncate max-w-[120px]">{selected.title}</span>
          {selected.status === "active" && (
            <button onClick={() => pauseSubtask(selected.id)} className="text-warn hover:text-bright text-[10px]">[pause]</button>
          )}
          {selected.status === "paused" && (
            <button onClick={() => resumeSubtask(selected.id)} className="text-ok hover:text-bright text-[10px]">[resume]</button>
          )}
        </>
      )}

      <input
        value={directive}
        onChange={(e) => setDirective(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSteer()}
        placeholder={selectedSubtask ? "steer subtask..." : "select subtask first"}
        className="w-48 bg-base border border-edge rounded px-2 py-0.5 text-[10px] text-txt placeholder:text-muted outline-none focus:border-brand"
        disabled={!selectedSubtask}
      />
      <button
        onClick={handleSteer}
        disabled={!directive.trim() || !selectedSubtask}
        className="px-2 py-0.5 bg-brand text-black rounded text-[10px] disabled:opacity-30"
      >
        steer
      </button>
    </div>
  );
}
