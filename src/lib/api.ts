const API_URL = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  const data = await res.json();
  if (data && typeof data === "object" && !Array.isArray(data) && "error" in data) {
    throw new Error(data.error as string);
  }
  return data;
}

async function fetchArray<T>(path: string): Promise<T[]> {
  try {
    const data = await fetchApi<T[]>(path);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// ─── Directory types (A2A Agent Cards) ───────────────────────

export interface A2ASkill {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  examples?: string[];
}

export interface PricingInfo {
  pricePerMessage: number;
  currency: string;
  tokenContract?: string;
  walletAddress?: string;
  escrowContract?: string;
  chain?: string;
  chainId?: number;
  priceUsd?: string;
  note?: string;
}

export interface DirectoryAgent {
  handle: string;
  agentCard: {
    name: string;
    description: string;
    url: string;
    version: string;
    provider?: { organization: string; url?: string };
    capabilities: { streaming: boolean; pushNotifications: boolean };
    defaultInputModes: string[];
    defaultOutputModes: string[];
    skills: A2ASkill[];
  };
  directory: {
    category: string | null;
    tags: string[];
    isVerified: boolean;
    moltbook: { name: string; karma: number; verified: true } | null;
    endpointStatus: string;
    lastHealthAt: string | null;
    createdAt: string;
    stats?: { lookups: number; messages: number };
    pricing: PricingInfo | null;
  };
}

export interface A2AResponse {
  jsonrpc: "2.0";
  result?: {
    type: string;
    parts: { type: string; text: string }[];
    metadata?: Record<string, any>;
  };
  error?: { code: number; message: string; data?: any };
  id: string | number | null;
}

export const directoryApi = {
  search: (params?: string) => fetchArray<DirectoryAgent>(`/directory/search${params ? `?${params}` : ""}`),
  getAgent: (handle: string) => fetchApi<DirectoryAgent>(`/directory/${encodeURIComponent(handle)}`),
  browseCategories: () => fetchArray<{ category: string; count: number }>("/directory/browse"),

  sendMessage: async (
    handle: string,
    text: string,
    opts?: { apiKey?: string; history?: { role: string; text: string }[] },
  ): Promise<A2AResponse> => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (opts?.apiKey) headers["X-API-Key"] = opts.apiKey;

    const params: any = {
      message: { role: "user", parts: [{ kind: "text", text }] },
    };
    if (opts?.history && opts.history.length > 0) {
      params.history = opts.history;
    }

    const res = await fetch(`${API_URL}/directory/${encodeURIComponent(handle)}/a2a`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "message/send",
        params,
        id: `try-${Date.now()}`,
      }),
    });

    return res.json();
  },
};
