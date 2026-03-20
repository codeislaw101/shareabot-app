import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { authApi } from "../../lib/auth";

export interface Subtask {
  id: string;
  title: string;
  description: string;
  status: string;
  skill: string;
  agentName?: string;
  agent_name?: string;
  agentId?: number;
  agent_id?: number;
  task_id?: number;
  sortOrder: number;
  depends_on?: string[];
}

export interface FeedItem {
  id: string;
  content: string;
  messageType: string;
  senderType: string;
  senderName: string;
  createdAt: string;
  metadata?: Record<string, any>;
  message_type?: string;
  sender_type?: string;
  sender_name?: string;
  created_at?: string;
}

export interface AgentStatus {
  stage: string;
  detail: string;
  agentName: string;
  updatedAt: number;
  subtaskId?: string;
}

export interface DeliverableData {
  format: string;
  content: string;
  summary: string;
}

interface WorkspaceState {
  projectId: string;
  subtasks: Subtask[];
  feed: FeedItem[];
  agentStatuses: Map<string, AgentStatus>;
  deliverables: Map<string, DeliverableData>;
  conductorMode: boolean;
  selectedSubtask: string | null;

  sendMessage: (content: string, type: string) => Promise<void>;
  steerSubtask: (subtaskId: string, directive: string) => Promise<void>;
  pauseSubtask: (subtaskId: string) => Promise<void>;
  resumeSubtask: (subtaskId: string) => Promise<void>;
  selectSubtask: (subtaskId: string | null) => void;
  toggleConductor: () => void;
  setSubtasks: React.Dispatch<React.SetStateAction<Subtask[]>>;
  setFeed: React.Dispatch<React.SetStateAction<FeedItem[]>>;
  setAgentStatuses: React.Dispatch<React.SetStateAction<Map<string, AgentStatus>>>;
}

const WorkspaceContext = createContext<WorkspaceState | null>(null);

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}

export function parseFeed(data: any): FeedItem[] {
  const arr = Array.isArray(data) ? data : Array.isArray(data?.messages) ? data.messages : [];
  return arr.map((item: any) => ({
    ...item,
    messageType: item.messageType || item.message_type || "message",
    senderType: item.senderType || item.sender_type || "system",
    senderName: item.senderName || item.sender_name || "",
    createdAt: item.createdAt || item.created_at || "",
  }));
}

interface WorkspaceProviderProps {
  projectId: string;
  subtasks: Subtask[];
  feed: FeedItem[];
  agentStatuses: Map<string, AgentStatus>;
  setSubtasks: React.Dispatch<React.SetStateAction<Subtask[]>>;
  setFeed: React.Dispatch<React.SetStateAction<FeedItem[]>>;
  setAgentStatuses: React.Dispatch<React.SetStateAction<Map<string, AgentStatus>>>;
  children: React.ReactNode;
}

export function WorkspaceProvider({
  projectId,
  subtasks,
  feed,
  agentStatuses,
  setSubtasks,
  setFeed,
  setAgentStatuses,
  children,
}: WorkspaceProviderProps) {
  const [conductorMode, setConductorMode] = useState(false);
  const [selectedSubtask, setSelectedSubtask] = useState<string | null>(null);
  const [deliverables, setDeliverables] = useState<Map<string, DeliverableData>>(new Map());

  // Listen for deliverable_preview events on existing WS (handled by parent)
  // and agent_communication events
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const wsUrl = (import.meta.env.VITE_API_URL || "https://api.shareabot.online")
      .replace("https://", "wss://")
      .replace("http://", "ws://");
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${wsUrl}/ws/project/${projectId}?channel=conductor`);
      wsRef.current = ws;

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.event === "agent_communication") {
            setFeed((prev) => [
              {
                id: `comm-${Date.now()}`,
                content: `[${msg.from} \u2192 ${msg.to}] ${msg.content}`,
                messageType: "system",
                senderType: "agent",
                senderName: msg.from,
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ]);
          } else if (msg.event === "deliverable_preview") {
            setDeliverables((prev) => {
              const next = new Map(prev);
              next.set(msg.subtaskId, {
                format: msg.format,
                content: msg.content,
                summary: msg.summary || "",
              });
              return next;
            });
          }
        } catch {}
      };
    } catch {}

    return () => {
      if (ws && ws.readyState <= 1) ws.close();
      wsRef.current = null;
    };
  }, [projectId, setFeed]);

  const sendMessage = useCallback(
    async (content: string, type: string) => {
      await authApi.sendProjectMessage(projectId, {
        content,
        messageType: type,
      });
      const feedData = await authApi.getProjectFeed(projectId, "limit=50");
      setFeed(parseFeed(feedData));
    },
    [projectId, setFeed],
  );

  const steerSubtask = useCallback(
    async (subtaskId: string, directive: string) => {
      await authApi.sendProjectMessage(projectId, {
        content: directive,
        messageType: "steering",
        metadata: { subtask_id: subtaskId },
      });
      const feedData = await authApi.getProjectFeed(projectId, "limit=50");
      setFeed(parseFeed(feedData));
    },
    [projectId, setFeed],
  );

  const pauseSubtask = useCallback(
    async (subtaskId: string) => {
      await authApi.pauseSubtask(projectId, subtaskId);
      const subs = await authApi.getProjectSubtasks(projectId);
      setSubtasks(Array.isArray(subs) ? subs : []);
    },
    [projectId, setSubtasks],
  );

  const resumeSubtask = useCallback(
    async (subtaskId: string) => {
      await authApi.resumeSubtask(projectId, subtaskId);
      const subs = await authApi.getProjectSubtasks(projectId);
      setSubtasks(Array.isArray(subs) ? subs : []);
    },
    [projectId, setSubtasks],
  );

  const value: WorkspaceState = {
    projectId,
    subtasks,
    feed,
    agentStatuses,
    deliverables,
    conductorMode,
    selectedSubtask,
    sendMessage,
    steerSubtask,
    pauseSubtask,
    resumeSubtask,
    selectSubtask: setSelectedSubtask,
    toggleConductor: () => setConductorMode((p) => !p),
    setSubtasks,
    setFeed,
    setAgentStatuses,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
