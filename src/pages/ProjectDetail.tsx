import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth, authApi } from "../lib/auth";
import { WorkingAnimation } from "../components/WorkingAnimation";
import { WorkspaceProvider, parseFeed, type Subtask, type FeedItem, type AgentStatus } from "../components/workspace/WorkspaceProvider";
import { ConductorToolbar } from "../components/workspace/ConductorToolbar";
import { AgentStatusBar } from "../components/workspace/AgentStatusBar";
import { SubtaskTimeline } from "../components/workspace/SubtaskTimeline";
import { SplitPreview } from "../components/workspace/SplitPreview";

interface ProjectFile {
  id: string;
  fileId: string;
  fileName: string;
  note: string;
  url: string;
  createdAt: string;
}

// Status icons and type badges kept for feed rendering

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<any>(null);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Brief editing
  const [editBrief, setEditBrief] = useState("");
  const [briefDirty, setBriefDirty] = useState(false);

  // Message input
  const [message, setMessage] = useState("");
  const [msgType, setMsgType] = useState<"message" | "steering">("message");
  const [sending, setSending] = useState(false);

  // Add subtask
  const [showAddSubtask, setShowAddSubtask] = useState(false);
  const [newSubTitle, setNewSubTitle] = useState("");
  const [newSubDesc, setNewSubDesc] = useState("");
  const [newSubSkill, setNewSubSkill] = useState("");

  // Action states
  const [decomposing, setDecomposing] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const autoLaunchedRef = useRef(false);
  const [deliverableData, setDeliverableData] = useState<{ format: string; content: string; summary: string } | null>(null);

  const feedEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // parseFeed is now imported from WorkspaceProvider

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [authLoading, user, navigate]);

  const loadProject = useCallback(async () => {
    if (!id) return;
    try {
      const [proj, subs, feedData, fileData] = await Promise.all([
        authApi.getProject(id),
        authApi.getProjectSubtasks(id).catch(() => []),
        authApi.getProjectFeed(id, "limit=50").catch(() => []),
        authApi.getProjectFiles(id).catch(() => []),
      ]);
      setProject(proj);
      setSubtasks(Array.isArray(subs) ? subs : []);
      setFeed(parseFeed(feedData));
      setFiles(Array.isArray(fileData) ? fileData : []);
      if (!briefDirty) setEditBrief(proj?.brief || proj?.metadata?.brief || "");

      // Restore last deliverable if returning to an existing project
      if (!deliverableData && proj?.metadata?.lastDeliverable?.taskId) {
        try {
          const taskData = await fetch(
            `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/tasks/${proj.metadata.lastDeliverable.taskId}`
          ).then(r => r.json());
          if (taskData?.deliverable_uri) {
            const d = typeof taskData.deliverable_uri === "string" ? JSON.parse(taskData.deliverable_uri) : taskData.deliverable_uri;
            setDeliverableData(d);
          }
        } catch {}
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, briefDirty]);

  useEffect(() => {
    if (!user || !id) return;
    loadProject();
  }, [user, id, loadProject]);

  // Auto-build for newly created projects
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    if (!project || !id || autoLaunchedRef.current || loading) return;
    const hasBrief = project.brief || project.metadata?.brief || project.description;
    if (hasBrief && feed.length === 0) {
      autoLaunchedRef.current = true;
      (async () => {
        setBuilding(true);
        try {
          const result = await authApi.buildProject(id);

          if (result.dispatched) {
            // Agent-dispatched: keep building=true, poll for completion
            // The polling interval (below) will pick up the deliverable
            // when the agent submits work and it appears in the feed
            const feedData = await authApi.getProjectFeed(id, "limit=50");
            setFeed(parseFeed(feedData));
            // Don't set building=false — the poll will handle it
            return;
          }

          // Direct build: fetch the deliverable immediately
          const [feedData, taskData] = await Promise.all([
            authApi.getProjectFeed(id, "limit=50"),
            result.taskId ? fetch(
              `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/tasks/${result.taskId}`
            ).then(r => r.json()).catch(() => null) : null,
          ]);
          setFeed(parseFeed(feedData));
          if (taskData?.deliverable_uri) {
            try {
              const d = typeof taskData.deliverable_uri === "string" ? JSON.parse(taskData.deliverable_uri) : taskData.deliverable_uri;
              setDeliverableData(d);
            } catch {}
          }
          setBuilding(false);
        } catch (err: any) {
          setError(err.message);
          setBuilding(false);
        }
      })();
    }
  }, [project, id, loading]);

  // Real-time WebSocket + fallback polling
  const [agentStatuses, setAgentStatuses] = useState<Map<string, AgentStatus>>(new Map());

  useEffect(() => {
    if (!user || !id) return;

    // Connect WebSocket for real-time updates
    const wsUrl = (import.meta.env.VITE_API_URL || "https://api.shareabot.online").replace("https://", "wss://").replace("http://", "ws://");
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${wsUrl}/ws/project/${id}`);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.event === "agent_progress") {
            setAgentStatuses((prev) => {
              const next = new Map(prev);
              next.set(String(msg.agentId), {
                stage: msg.stage,
                detail: msg.detail || "",
                agentName: msg.agentName || `Agent #${msg.agentId}`,
                updatedAt: Date.now(),
                subtaskId: msg.subtaskId,
              });
              return next;
            });
            // If it's a feed-worthy event, refresh feed
            if (msg.stage === "accepted" || msg.stage === "executing" || msg.stage === "reviewing" || msg.stage === "completed" || msg.stage === "failed") {
              authApi.getProjectFeed(id, "limit=50").then((d) => setFeed(parseFeed(d))).catch(() => {});
            }
            // Stop building spinner on terminal states
            if (msg.stage === "failed" || msg.stage === "cancelled") {
              setBuilding(false);
            }
          } else if (msg.event === "feed_update") {
            authApi.getProjectFeed(id, "limit=50").then((d) => setFeed(parseFeed(d))).catch(() => {});
            authApi.getProjectSubtasks(id).then((s) => setSubtasks(Array.isArray(s) ? s : [])).catch(() => {});
          }
        } catch {}
      };
    } catch {}

    // Fallback poll every 5s (faster when building)
    const interval = setInterval(async () => {
      try {
        const [feedData, subs] = await Promise.all([
          authApi.getProjectFeed(id, "limit=50"),
          authApi.getProjectSubtasks(id),
        ]);
        const parsed = parseFeed(feedData);
        setFeed(parsed);
        setSubtasks(Array.isArray(subs) ? subs : []);

        // Check if a deliverable arrived (agent completed)
        const deliverableMsg = parsed.find(m => m.messageType === "deliverable");
        if (deliverableMsg && !deliverableData) {
          // Try to load the deliverable
          const taskId = (deliverableMsg as any).metadata?.taskId;
          if (taskId) {
            const taskData = await fetch(
              `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/tasks/${taskId}`
            ).then(r => r.json()).catch(() => null);
            if (taskData?.deliverable_uri) {
              try {
                const d = typeof taskData.deliverable_uri === "string" ? JSON.parse(taskData.deliverable_uri) : taskData.deliverable_uri;
                setDeliverableData(d);
                setBuilding(false);
              } catch {}
            }
          }
        }

        // Also check workspace metadata for lastDeliverable
        if (!deliverableData) {
          const projData = await authApi.getProject(id).catch(() => null);
          if (projData?.metadata?.lastDeliverable?.taskId) {
            const taskData = await fetch(
              `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/tasks/${projData.metadata.lastDeliverable.taskId}`
            ).then(r => r.json()).catch(() => null);
            if (taskData?.deliverable_uri) {
              try {
                const d = typeof taskData.deliverable_uri === "string" ? JSON.parse(taskData.deliverable_uri) : taskData.deliverable_uri;
                setDeliverableData(d);
                setBuilding(false);
              } catch {}
            }
          }
        }
      } catch {}
    }, 5000);

    return () => {
      clearInterval(interval);
      if (ws && ws.readyState <= 1) ws.close();
    };
  }, [user, id]);

  // Auto-scroll feed
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [feed]);

  async function handleSaveBrief() {
    if (!id || !briefDirty) return;
    try {
      await authApi.updateProject(id, { brief: editBrief });
      setBriefDirty(false);
      setProject((p: any) => ({ ...p, brief: editBrief }));
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !message.trim()) return;
    const msg = message.trim();
    setSending(true);
    setMessage("");
    try {
      // Save message to feed (orchestrator will respond via LLM)
      await authApi.sendProjectMessage(id, { content: msg, messageType: "message" });
      const feedData = await authApi.getProjectFeed(id, "limit=50");
      setFeed(parseFeed(feedData));

      // Only rebuild if no deliverable exists yet and no agent task is active
      if (!deliverableData && !building) {
        setBuilding(true);
        const result = await authApi.buildProject(id);

        if (result.dispatched) {
          // Agent is handling it — don't set building=false, poll will handle
        } else if (result.taskId) {
          const feedData2 = await authApi.getProjectFeed(id, "limit=50");
          setFeed(parseFeed(feedData2));
          const taskData = await fetch(
            `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/tasks/${result.taskId}`
          ).then(r => r.json()).catch(() => null);
          if (taskData?.deliverable_uri) {
            try {
              const d = typeof taskData.deliverable_uri === "string" ? JSON.parse(taskData.deliverable_uri) : taskData.deliverable_uri;
              setDeliverableData(d);
            } catch {}
          }
          setBuilding(false);
        }
      }
      // If deliverable already exists, the message was just a chat with the orchestrator
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleAddSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !newSubTitle.trim()) return;
    try {
      await authApi.addSubtask(id, {
        title: newSubTitle.trim(),
        description: newSubDesc.trim() || undefined,
        skill: newSubSkill.trim() || undefined,
      });
      setNewSubTitle("");
      setNewSubDesc("");
      setNewSubSkill("");
      setShowAddSubtask(false);
      const subs = await authApi.getProjectSubtasks(id);
      setSubtasks(Array.isArray(subs) ? subs : []);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleDeleteSubtask(subId: string) {
    if (!id) return;
    try {
      await authApi.deleteSubtask(id, subId);
      setSubtasks((s) => s.filter((t) => t.id !== subId));
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handlePauseResume(sub: Subtask) {
    if (!id) return;
    try {
      if (sub.status === "paused") {
        await authApi.resumeSubtask(id, sub.id);
      } else {
        await authApi.pauseSubtask(id, sub.id);
      }
      const subs = await authApi.getProjectSubtasks(id);
      setSubtasks(Array.isArray(subs) ? subs : []);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleMoveSubtask(index: number, direction: -1 | 1) {
    if (!id) return;
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= subtasks.length) return;
    const reordered = [...subtasks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIndex, 0, moved);
    setSubtasks(reordered);
    try {
      await authApi.reorderSubtasks(id, reordered.map((s) => s.id));
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleDecompose() {
    if (!id) return;
    setDecomposing(true);
    setError(null);
    try {
      await authApi.decomposeProject(id);
      const subs = await authApi.getProjectSubtasks(id);
      setSubtasks(Array.isArray(subs) ? subs : []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDecomposing(false);
    }
  }

  async function handleDispatch() {
    if (!id) return;
    setDispatching(true);
    setError(null);
    try {
      await authApi.dispatchProject(id);
      const [subs, feedData] = await Promise.all([
        authApi.getProjectSubtasks(id),
        authApi.getProjectFeed(id, "limit=50"),
      ]);
      setSubtasks(Array.isArray(subs) ? subs : []);
      setFeed(parseFeed(feedData));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDispatching(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!id || !e.target.files?.length) return;
    setUploading(true);
    setError(null);
    try {
      const file = e.target.files[0];
      const uploaded = await authApi.uploadFile(file);
      await authApi.addProjectFile(id, { fileId: uploaded.fileId, note: file.name });
      const fileData = await authApi.getProjectFiles(id);
      setFiles(Array.isArray(fileData) ? fileData : []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemoveFile(pfId: string) {
    if (!id) return;
    try {
      await authApi.removeProjectFile(id, pfId);
      setFiles((f) => f.filter((x) => x.id !== pfId));
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleDeleteProject() {
    if (!id || !confirm("Delete this project? This cannot be undone.")) return;
    try {
      await authApi.deleteProject(id);
      navigate("/projects");
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (authLoading || loading) {
    return <div className="max-w-5xl mx-auto px-4 py-20 text-center text-muted text-sm">loading...</div>;
  }

  if (!project) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-muted text-sm mb-4">project not found</div>
        <Link to="/projects" className="text-xs text-brand hover:text-brand-dim">back to projects</Link>
      </div>
    );
  }

  const completedCount = subtasks.filter((s) => s.status === "completed" || s.status === "done").length;
  const activeCount = subtasks.filter((s) => s.status === "active" || s.status === "running").length;

  // Determine what to show in the preview canvas
  const previewContent = (() => {
    if (deliverableData) {
      if (deliverableData.format === "html" || deliverableData.format === "image" || deliverableData.format === "data" || deliverableData.format === "mixed") {
        return { type: "html" as const, content: deliverableData.content };
      }
      if (deliverableData.format === "3d") {
        // 3D model — render with model-viewer in iframe
        const modelUrl = deliverableData.content; // URL to .glb file
        const viewerHtml = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js"></script>
<style>*{margin:0;box-sizing:border-box}body{background:#0a0a0a;overflow:hidden}
model-viewer{width:100vw;height:100vh;--poster-color:#0a0a0a}
</style></head><body>
<model-viewer src="${modelUrl}" auto-rotate camera-controls shadow-intensity="1"
  environment-image="neutral" exposure="0.8"
  style="background:#0a0a0a"></model-viewer>
</body></html>`;
        return { type: "3d" as const, content: viewerHtml, modelUrl };
      }
      if (deliverableData.format === "code") {
        return { type: "code" as const, content: deliverableData.content };
      }
      if (deliverableData.format === "document") {
        return { type: "document" as const, content: deliverableData.content };
      }
    }
    return null;
  })();

  return (
    <WorkspaceProvider
      projectId={id!}
      subtasks={subtasks}
      feed={feed}
      agentStatuses={agentStatuses}
      setSubtasks={setSubtasks}
      setFeed={setFeed}
      setAgentStatuses={setAgentStatuses}
    >
    <div className="fixed inset-0 bg-base flex flex-col z-40">
      {/* Top bar */}
      <div className="h-12 border-b border-edge flex items-center px-4 shrink-0 gap-4">
        <Link to="/" className="font-bold text-bright shrink-0" style={{ fontSize: "18px", letterSpacing: "-0.03em" }}>
          share<span className="text-brand">abot</span>
        </Link>
        <div className="w-px h-5 bg-edge" />
        <span className="text-xs text-bright truncate">{project.name}</span>
        {building && (
          <span className="flex items-center gap-1.5 shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand"></span>
            </span>
            <span className="text-[10px] text-brand">building...</span>
          </span>
        )}
        {previewContent && !building && (
          <span className="text-[10px] text-ok shrink-0">&#10003; ready</span>
        )}
        <div className="ml-auto flex items-center gap-4">
          <ConductorToolbar />
          {previewContent && (
            <>
              <button
                type="button"
                onClick={() => {
                  const isHtml = previewContent.type === "html";
                  const ext = isHtml ? "html" : previewContent.type === "code" ? "txt" : "md";
                  const blob = new Blob([previewContent.content], { type: isHtml ? "text/html" : "text/plain" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = `${project.name.toLowerCase().replace(/\s+/g, "-")}.${ext}`;
                  a.click();
                }}
                className="text-[10px] text-muted hover:text-bright transition-colors"
              >
                download
              </button>
              <button
                type="button"
                onClick={() => {
                  const isHtml = previewContent.type === "html";
                  const blob = new Blob(
                    [isHtml ? previewContent.content : `<html><body style="background:#0a0a0a;color:#e0e0e0;font-family:monospace;padding:20px;font-size:13px;white-space:pre-wrap">${previewContent.content.replace(/</g, "&lt;")}</body></html>`],
                    { type: "text/html" }
                  );
                  window.open(URL.createObjectURL(blob), "_blank");
                }}
                className="text-[10px] text-brand hover:text-brand-dim transition-colors"
              >
                open in new tab
              </button>
            </>
          )}
          <Link to="/projects" className="text-[10px] text-muted hover:text-bright transition-colors">
            my projects
          </Link>
          <button
            type="button"
            onClick={handleDeleteProject}
            className="text-[10px] text-muted hover:text-err transition-colors"
          >
            delete
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-err bg-err/10 px-4 py-2 text-err text-xs flex items-center">
          {error}
          <button type="button" onClick={() => setError(null)} className="ml-3 text-muted hover:text-bright">dismiss</button>
        </div>
      )}

      {/* Main split */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: Chat panel */}
        <div className="w-[420px] shrink-0 border-r border-edge flex flex-col">
          {/* Feed */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {feed.length === 0 && !building ? (
              <div className="text-center py-16">
                <div className="text-xl mb-3 text-muted/30">&#9672;</div>
                <div className="text-xs text-muted">your project workspace</div>
                <div className="text-[10px] text-muted/50 mt-1">messages and build progress will appear here</div>
              </div>
            ) : (
              feed.map((item) => {
                const isUser = item.senderType === "user";
                const isSystem = item.senderType === "system" && item.messageType === "status";
                const isDeliverable = item.messageType === "deliverable";
                return (
                  <div key={item.id}>
                    {isUser ? (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] bg-brand/10 border border-brand/20 px-3 py-2 text-xs text-bright leading-relaxed whitespace-pre-wrap">
                          {item.content}
                        </div>
                      </div>
                    ) : isSystem ? (
                      <div className="text-center">
                        <span className="text-[10px] text-muted/60">{item.content}</span>
                      </div>
                    ) : isDeliverable ? (
                      <div className="border border-ok/20 bg-ok/5 px-3 py-2">
                        <div className="text-[10px] text-ok mb-1 font-semibold">&#10003; deliverable ready</div>
                        <div className="text-xs text-muted leading-relaxed">{item.content.substring(0, 150)}</div>
                      </div>
                    ) : (
                      <div className="max-w-[90%]">
                        <div className="text-[9px] text-muted mb-1">{item.senderName || "System"}</div>
                        <div className="text-xs text-txt leading-relaxed whitespace-pre-wrap">{item.content}</div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {building && (
              <div className="flex items-center gap-2 py-2">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-brand"></span>
                </span>
                <span className="text-xs text-muted">working on it...</span>
              </div>
            )}
            <div ref={feedEndRef} />
          </div>

          {/* Subtask timeline */}
          {subtasks.length > 0 && (
            <div className="border-t border-edge shrink-0 max-h-[200px] overflow-y-auto">
              <SubtaskTimeline />
            </div>
          )}

          {/* Input */}
          <form onSubmit={handleSendMessage} className="border-t border-edge p-3">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder={previewContent ? "ask for changes..." : "describe what you want..."}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={building}
                className="flex-1 px-3 py-2.5 bg-panel border border-edge text-bright text-xs focus:border-brand outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!message.trim() || sending || building}
                className="px-4 py-2.5 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all disabled:opacity-40 shrink-0"
              >
                {sending || building ? "..." : "send"}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT: Canvas */}
        <div className="flex-1 flex flex-col">
          {/* Browser-like chrome */}
          <div className="h-9 border-b border-edge flex items-center px-4 gap-2 shrink-0">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-err/40" />
              <div className="w-2.5 h-2.5 rounded-full bg-warn/40" />
              <div className="w-2.5 h-2.5 rounded-full bg-ok/40" />
            </div>
            <div className="flex-1 mx-3">
              <div className="bg-panel border border-edge px-3 py-1 text-[10px] text-muted font-mono truncate">
                {previewContent ? `shareabot.online/preview/${project.name.toLowerCase().replace(/\s+/g, "-")}` : "preview"}
              </div>
            </div>
          </div>

          {/* Preview area */}
          <SplitPreview
            mainDeliverable={previewContent ? { format: previewContent.type, content: previewContent.content } : null}
            building={building}
            buildingSlot={<WorkingAnimation />}
          />
        </div>
      </div>

      {/* Agent status bar */}
      <AgentStatusBar />
    </div>
    </WorkspaceProvider>
  );
}
