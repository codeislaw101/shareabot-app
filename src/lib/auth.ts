import { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { createElement } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  tier: "free" | "starter" | "pro" | "power";
  wallets: Wallet[];
  apiKeys: ApiKey[];
}

export interface Wallet {
  id: string;
  address: string;
  chainId: number;
  label: string;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
}

export interface Usage {
  tokensUsed: number;
  tokensLimit: number;
  daily: { date: string; tokens: number }[];
}

export interface Invoice {
  id: string;
  amount: number;
  currency: string;
  status: string;
  date: string;
  url: string;
}

export interface OperatorProfile {
  id: string;
  userId: string;
  displayName: string;
  bio: string;
  payoutMethod: "crypto" | "stripe";
  walletAddress: string | null;
  stripeConnected: boolean;
  createdAt: string;
}

export interface Earning {
  id: string;
  taskId: number;
  agentName: string;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  source: "escrow" | "subscription";
  createdAt: string;
}

export interface EarningsSummary {
  totalEarned: number;
  pendingBalance: number;
  thisMonth: number;
  payoutInProgress: number;
  daily: { date: string; amount: number }[];
}

export interface Payout {
  id: string;
  amount: number;
  method: string;
  status: "pending" | "processing" | "completed" | "failed";
  createdAt: string;
  txHash: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  getToken: () => string | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

async function authFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("shareabot_token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string> || {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...opts, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.message || `Request failed (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Authenticated API helpers
export const authApi = {
  getUsage: () => authFetch<Usage>("/auth/usage"),
  addWallet: (address: string, chainId: number, label: string) =>
    authFetch<Wallet>("/auth/wallets", {
      method: "POST",
      body: JSON.stringify({ address, chainId, label }),
    }),
  removeWallet: (id: string) =>
    authFetch<void>(`/auth/wallets/${id}`, { method: "DELETE" }),
  createApiKey: (name: string) =>
    authFetch<{ id: string; name: string; key: string; prefix: string; createdAt: string }>("/auth/api-keys", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  deleteApiKey: (id: string) =>
    authFetch<void>(`/auth/api-keys/${id}`, { method: "DELETE" }),
  checkout: (tier: string) =>
    authFetch<{ url: string }>("/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ tier }),
    }),
  getPortal: () => authFetch<{ url: string }>("/billing/portal"),
  getInvoices: () => authFetch<Invoice[]>("/billing/invoices"),

  // Operator endpoints
  getOperatorProfile: () => authFetch<OperatorProfile>("/operator/profile"),
  registerOperator: (data: { displayName?: string; bio?: string }) =>
    authFetch<OperatorProfile>("/operator/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getEarnings: (params?: string) =>
    authFetch<Earning[]>(`/operator/earnings${params ? `?${params}` : ""}`),
  getEarningsSummary: () => authFetch<EarningsSummary>("/operator/earnings/summary"),
  requestPayout: (data: { amount: number; method: string }) =>
    authFetch<Payout>("/operator/payout", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getPayouts: (params?: string) =>
    authFetch<Payout[]>(`/operator/payouts${params ? `?${params}` : ""}`),
  updatePayoutSettings: (data: { method: string; walletAddress?: string }) =>
    authFetch<void>("/operator/payout-settings", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  startStripeConnect: () =>
    authFetch<{ url: string }>("/operator/stripe-connect", { method: "POST" }),
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("shareabot_token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const u = await authFetch<User>("/auth/me");
      setUser(u);
    } catch {
      localStorage.removeItem("shareabot_token");
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await authFetch<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("shareabot_token", res.token);
    setUser(res.user);
  };

  const signup = async (email: string, password: string, name: string) => {
    const res = await authFetch<{ token: string; user: User }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    });
    localStorage.setItem("shareabot_token", res.token);
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem("shareabot_token");
    setUser(null);
  };

  const getToken = () => localStorage.getItem("shareabot_token");

  return createElement(
    AuthContext.Provider,
    { value: { user, loading, login, signup, logout, refreshUser, getToken } },
    children
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
