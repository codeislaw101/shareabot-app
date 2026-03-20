import { useWorkspace } from "./WorkspaceProvider";

interface PreviewContentProps {
  format: string;
  content: string;
}

function PreviewContent({ format, content }: PreviewContentProps) {
  if (format === "html" || format === "image" || format === "data" || format === "mixed") {
    return (
      <iframe
        srcDoc={content}
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
        title="preview"
      />
    );
  }

  if (format === "3d") {
    const viewerHtml = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js"><\/script>
<style>*{margin:0;box-sizing:border-box}body{background:#0a0a0a;overflow:hidden}
model-viewer{width:100vw;height:100vh;--poster-color:#0a0a0a}
</style></head><body>
<model-viewer src="${content}" auto-rotate camera-controls shadow-intensity="1"
  environment-image="neutral" exposure="0.8"
  style="background:#0a0a0a"></model-viewer>
</body></html>`;
    return (
      <iframe
        srcDoc={viewerHtml}
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin"
        title="3d-preview"
      />
    );
  }

  if (format === "code") {
    return (
      <pre className="p-4 text-xs text-txt overflow-auto h-full whitespace-pre-wrap font-mono">
        {content}
      </pre>
    );
  }

  return <div className="p-4 text-sm text-txt whitespace-pre-wrap">{content}</div>;
}

interface SplitPreviewProps {
  mainDeliverable: { format: string; content: string } | null;
  building: boolean;
  buildingSlot: React.ReactNode;
}

export function SplitPreview({ mainDeliverable, building, buildingSlot }: SplitPreviewProps) {
  const { subtasks, deliverables, selectedSubtask, conductorMode } = useWorkspace();

  // In conductor mode, show split view for active subtasks with deliverables
  const activeSubs = conductorMode
    ? subtasks.filter((s) => ["active", "running"].includes(s.status) && deliverables.has(s.id))
    : [];

  const selectedDeliverable = selectedSubtask ? deliverables.get(selectedSubtask) : null;

  const showSplit = conductorMode && activeSubs.length > 1;
  const content = selectedDeliverable || mainDeliverable;

  if (showSplit) {
    const cols = Math.min(activeSubs.length, 2);
    return (
      <div
        className="flex-1 grid gap-px bg-edge"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {activeSubs.slice(0, 4).map((sub) => {
          const del = deliverables.get(sub.id);
          if (!del) return null;
          return (
            <div key={sub.id} className="bg-base flex flex-col min-h-0">
              <div className="px-2 py-0.5 text-[10px] text-muted bg-panel border-b border-edge truncate shrink-0">
                {sub.title} — {sub.agentName || sub.agent_name || "Agent"}
              </div>
              <div className="flex-1 overflow-auto">
                <PreviewContent format={del.format} content={del.content} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (!content) {
    return (
      <div className="flex-1 flex items-center justify-center bg-base">
        {building ? (
          buildingSlot
        ) : (
          <div className="text-center">
            <div className="text-4xl mb-4 text-muted/10">{"\u25C8"}</div>
            <div className="text-xs text-muted/40">preview will appear here</div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 relative bg-base">
      {content.format === "html" || content.format === "image" || content.format === "data" || content.format === "mixed" || content.format === "3d" ? (
        <div className="absolute inset-0">
          <PreviewContent format={content.format} content={content.content} />
        </div>
      ) : (
        <div className="absolute inset-0 overflow-auto">
          <PreviewContent format={content.format} content={content.content} />
        </div>
      )}
    </div>
  );
}
