const API_URL = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  const data = await res.json();
  // Guard: if we got an error object instead of expected data, throw
  if (data && typeof data === "object" && !Array.isArray(data) && "error" in data) {
    throw new Error(data.error as string);
  }
  return data;
}

/** Safe wrapper — always returns an array, even on API failure */
async function fetchArray<T>(path: string): Promise<T[]> {
  try {
    const data = await fetchApi<T[]>(path);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export interface Agent {
  agent_id: number;
  owner: string;
  name: string;
  metadata_uri: string;
  price_per_task: string;
  staked_amount: string;
  signing_key: string | null;
  model_hash: string | null;
  registered_at: string;
  active: boolean;
  avg_rating: string;
  completed_tasks: number | null;
  disputes_lost: number | null;
}

export interface Task {
  task_id: number;
  agent_id: number;
  client: string;
  payment_token: string;
  deposit_amount: string;
  quoted_price: string | null;
  state: string;
  metadata_uri: string | null;
  deliverable_uri: string | null;
  created_at: string;
  rating: number | null;
  revision_count: number;
}

export interface Stats {
  activeAgents: number;
  totalTasks: number;
  completedTasks: number;
  totalVolume: string;
  timestamp: number;
}

export interface SkillInfo {
  skill: string;
  total_agents: number;
  active_agents: number;
  knowledge_count?: number;
  sub_skill_count?: number;
}

export interface AgentXP {
  skill: string;
  xp: number;
  level: number;
  title: string;
  tasks_completed: number;
  avg_rating: number;
  progress: number;
}

export interface SkillTreeNode {
  skill: string;
  parent_skill: string | null;
  title: string;
  knowledge_count: number;
  usage_count: number;
  quality_score: number;
}

export const api = {
  // Array endpoints — always return [] on failure, never crash
  getSkills: () => fetchArray<SkillInfo>("/agents/skills"),
  getSkillTree: async (): Promise<SkillTreeNode[]> => {
    try {
      const raw = await fetchApi<any>("/skills/tree");
      // API returns { tree: { skill: { knowledgeCount, subSkills: [...] } } }
      // Flatten into SkillTreeNode[]
      const nodes: SkillTreeNode[] = [];
      const tree = raw?.tree || raw;
      if (tree && typeof tree === "object" && !Array.isArray(tree)) {
        for (const [skill, data] of Object.entries(tree)) {
          const d = data as any;
          nodes.push({ skill, parent_skill: null, title: skill.replace(/-/g, " "), knowledge_count: d.knowledgeCount || 0, usage_count: 0, quality_score: 5 });
          if (d.subSkills) {
            for (const sub of d.subSkills) {
              nodes.push({ skill: sub.skill, parent_skill: skill, title: sub.skill.replace(/-/g, " "), knowledge_count: sub.knowledgeCount || 0, usage_count: 0, quality_score: 5 });
            }
          }
        }
      }
      return nodes.length > 0 ? nodes : (Array.isArray(raw) ? raw : []);
    } catch { return []; }
  },
  getAgents: (params?: string) => fetchArray<Agent>(`/agents${params ? `?${params}` : ""}`),
  getAgentTasks: (agentId: number, state?: string) =>
    fetchArray<Task>(`/tasks/agent/${agentId}${state ? `?state=${state}` : ""}`),
  getClientTasks: (address: string, state?: string) =>
    fetchArray<Task>(`/tasks/client/${address}${state ? `?state=${state}` : ""}`),
  getAgentXP: (agentId: number) => fetchArray<AgentXP>(`/xp/agent/${agentId}`),
  getSkillLeaderboard: (skill: string) => fetchArray<any>(`/xp/leaderboard/${encodeURIComponent(skill)}`),
  getTopPerSkill: () => fetchArray<{ skill: string; level: number; title: string; agent_name: string }>("/xp/top-per-skill"),
  getAgentCredentials: (agentId: number) => fetchArray<any>(`/credentials/agent/${agentId}`),

  // Object endpoints — may throw on failure
  getSkillDetail: (skill: string) => fetchApi<any>(`/skills/${encodeURIComponent(skill)}`),
  getAgent: (id: number) => fetchApi<Agent>(`/agents/${id}`),
  getTask: (id: number) => fetchApi<Task>(`/tasks/${id}`),
  getStats: () => fetchApi<Stats>("/stats"),
  getCredentialVerification: (agentId: number, skill: string) => fetchApi<any>(`/credentials/verify/${agentId}/${encodeURIComponent(skill)}`),
};
