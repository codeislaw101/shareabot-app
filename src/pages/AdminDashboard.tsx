import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

function getAdminSecret(): string | null {
  return localStorage.getItem("shareabot_admin_secret");
}

function setAdminSecret(s: string) {
  localStorage.setItem("shareabot_admin_secret", s);
}

async function adminFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const secret = getAdminSecret();
  if (!secret) throw new Error("No admin secret");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-admin-secret": secret,
    ...((opts.headers as Record<string, string>) || {}),
  };
  const res = await fetch(`${API_URL}/admin${path}`, { ...opts, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

// ── Types ──
interface Overview {
  users: { total: number; byTier: Record<string, number> };
  operators: number;
  agents: { total: number; active: number; inactive: number };
  tasks: { total: number; byState: Record<string, number> };
  revenue: number;
  payouts: number;
  monthlyActiveUsers: number;
  tokenUsageThisMonth: number;
}

interface AdminUser {
  id: string;
  email: string;
  name: string;
  tier: string;
  tokens_used: number;
  tokens_limit: number;
  created_at: string;
  last_activity: string | null;
}

interface AdminUserDetail {
  user: AdminUser & { password_hash?: string; stripe_customer_id?: string };
  wallets: { id: string; address: string; chain_id: number; label: string }[];
  apiKeys: { id: string; key_prefix: string; name: string; created_at: string }[];
  usageEvents: { id: string; tokens: number; event_type: string; created_at: string }[];
  billingHistory: { id: string; amount_cents: number; currency: string; status: string; created_at: string }[];
  operatorProfile: { total_earned: string; pending_balance: string; payout_method: string } | null;
}

interface AdminOperator {
  id: string;
  email: string;
  name: string;
  payout_method: string;
  total_earned: string;
  total_paid_out: string;
  pending_balance: string;
  agents_count: number;
}

interface AdminPayout {
  id: string;
  user_id: string;
  email: string;
  name: string;
  amount: string;
  currency: string;
  method: string;
  status: string;
  tx_hash: string | null;
  created_at: string;
}

interface AdminTask {
  task_id: number;
  agent_id: number;
  agent_name: string;
  client: string;
  deposit_amount: string;
  state: string;
  created_at: string;
}

interface Revenue {
  today: number;
  thisWeek: number;
  thisMonth: number;
  allTime: number;
  byDay: { date: string; amount: number }[];
}

interface AdminAgent {
  agent_id: number;
  name: string;
  owner: string;
  active: boolean;
  metadata_uri: string;
  completed_tasks: number;
  avg_rating: string;
  total_ratings: number;
}

type Section = "overview" | "users" | "agents" | "operators" | "payouts" | "tasks" | "revenue";

export function AdminDashboard() {
  const [searchParams] = useSearchParams();
  const [authed, setAuthed] = useState(false);
  const [secretInput, setSecretInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("overview");

  // Data
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(0);
  const [userSearch, setUserSearch] = useState("");
  const [userTierFilter, setUserTierFilter] = useState("");
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<AdminUserDetail | null>(null);
  const [editingTier, setEditingTier] = useState<string | null>(null);

  const [operators, setOperators] = useState<AdminOperator[]>([]);
  const [agents, setAgents] = useState<AdminAgent[]>([]);
  const [payouts, setPayouts] = useState<AdminPayout[]>([]);
  const [payoutsTotal, setPayoutsTotal] = useState(0);
  const [payoutsPage, setPayoutsPage] = useState(0);
  const [payoutStatusFilter, setPayoutStatusFilter] = useState("");
  const [txHashInput, setTxHashInput] = useState<Record<string, string>>({});

  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [tasksTotal, setTasksTotal] = useState(0);
  const [tasksPage, setTasksPage] = useState(0);
  const [taskStateFilter, setTaskStateFilter] = useState("");

  const [revenue, setRevenue] = useState<Revenue | null>(null);

  // Check secret from URL param on mount
  useEffect(() => {
    const paramSecret = searchParams.get("secret");
    if (paramSecret) {
      setAdminSecret(paramSecret);
    }
    if (getAdminSecret()) {
      setAuthed(true);
    }
  }, [searchParams]);

  // Load overview when authed
  const loadOverview = useCallback(async () => {
    try {
      const data = await adminFetch<Overview>("/overview");
      setOverview(data);
    } catch (err: any) {
      setError(err.message);
      if (err.message.includes("403") || err.message.includes("Forbidden")) {
        setAuthed(false);
        localStorage.removeItem("shareabot_admin_secret");
      }
    }
  }, []);

  useEffect(() => {
    if (authed) loadOverview();
  }, [authed, loadOverview]);

  // Load section data
  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("limit", "20");
    params.set("offset", String(usersPage * 20));
    if (userSearch) params.set("search", userSearch);
    if (userTierFilter) params.set("tier", userTierFilter);
    try {
      const data = await adminFetch<{ users: AdminUser[]; total: number }>(
        `/users?${params}`
      );
      setUsers(data.users);
      setUsersTotal(data.total);
    } catch (err: any) {
      setError(err.message);
    }
  }, [usersPage, userSearch, userTierFilter]);

  const loadOperators = useCallback(async () => {
    try {
      const data = await adminFetch<{ operators: AdminOperator[] }>("/operators");
      setOperators(data.operators);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  const loadAgents = useCallback(async () => {
    try {
      const data = await fetch("https://api.shareabot.online/agents").then(r => r.json()) as AdminAgent[];
      setAgents(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  const loadPayouts = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("limit", "20");
    params.set("offset", String(payoutsPage * 20));
    if (payoutStatusFilter) params.set("status", payoutStatusFilter);
    try {
      const data = await adminFetch<{ payouts: AdminPayout[]; total: number }>(
        `/payouts?${params}`
      );
      setPayouts(data.payouts);
      setPayoutsTotal(data.total);
    } catch (err: any) {
      setError(err.message);
    }
  }, [payoutsPage, payoutStatusFilter]);

  const loadTasks = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("limit", "20");
    params.set("offset", String(tasksPage * 20));
    if (taskStateFilter) params.set("state", taskStateFilter);
    try {
      const data = await adminFetch<{ tasks: AdminTask[]; total: number }>(
        `/tasks?${params}`
      );
      setTasks(data.tasks);
      setTasksTotal(data.total);
    } catch (err: any) {
      setError(err.message);
    }
  }, [tasksPage, taskStateFilter]);

  const loadRevenue = useCallback(async () => {
    try {
      const data = await adminFetch<Revenue>("/revenue");
      setRevenue(data);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (!authed) return;
    if (section === "users") loadUsers();
    if (section === "agents") loadAgents();
    if (section === "operators") loadOperators();
    if (section === "payouts") loadPayouts();
    if (section === "tasks") loadTasks();
    if (section === "revenue") loadRevenue();
  }, [authed, section, loadUsers, loadAgents, loadOperators, loadPayouts, loadTasks, loadRevenue]);

  // Actions
  async function handleExpandUser(userId: string) {
    if (expandedUser === userId) {
      setExpandedUser(null);
      setUserDetail(null);
      return;
    }
    try {
      const data = await adminFetch<AdminUserDetail>(`/users/${userId}`);
      setUserDetail(data);
      setExpandedUser(userId);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleUpdateTier(userId: string, newTier: string) {
    try {
      await adminFetch(`/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({ tier: newTier }),
      });
      setEditingTier(null);
      loadUsers();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handlePayoutAction(
    payoutId: string,
    status: string,
    txHash?: string
  ) {
    try {
      await adminFetch(`/payouts/${payoutId}`, {
        method: "PUT",
        body: JSON.stringify({ status, tx_hash: txHash || undefined }),
      });
      loadPayouts();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleLogin() {
    setAdminSecret(secretInput);
    try {
      await adminFetch<Overview>("/overview");
      setAuthed(true);
      setError(null);
    } catch {
      localStorage.removeItem("shareabot_admin_secret");
      setError("Invalid admin secret");
    }
  }

  // ── Auth gate ──
  if (!authed) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
          admin access
        </div>
        <h1 className="text-2xl font-bold text-bright mb-6">Platform Admin</h1>
        {error && (
          <div className="border border-err px-3 py-2 text-err text-xs mb-4">
            {error}
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="password"
            placeholder="admin secret"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            className="flex-1 px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
          />
          <button
            onClick={handleLogin}
            className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
          >
            enter
          </button>
        </div>
      </div>
    );
  }

  const sections: Section[] = [
    "overview",
    "users",
    "agents",
    "operators",
    "payouts",
    "tasks",
    "revenue",
  ];

  const fmt = (n: number) => n.toLocaleString();
  const fmtMoney = (n: number) => `$${n.toFixed(2)}`;
  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const tierColors: Record<string, string> = {
    free: "text-muted",
    starter: "text-info",
    pro: "text-brand",
    power: "text-ok",
  };

  const statusColors: Record<string, string> = {
    pending: "text-muted",
    processing: "text-warn",
    completed: "text-ok",
    failed: "text-err",
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
            admin dashboard
          </div>
          <h1 className="text-2xl font-bold text-bright">Platform Admin</h1>
        </div>
        <button
          onClick={() => {
            localStorage.removeItem("shareabot_admin_secret");
            setAuthed(false);
          }}
          className="text-[10px] px-2.5 py-1 border border-edge text-muted hover:text-err hover:border-err transition-all"
        >
          sign out
        </button>
      </div>

      {/* Section nav */}
      <div className="flex gap-1 mb-8 overflow-x-auto">
        {sections.map((s) => (
          <button
            key={s}
            onClick={() => setSection(s)}
            className={`px-3 py-1.5 text-xs border transition-all whitespace-nowrap ${
              section === s
                ? "border-brand text-brand"
                : "border-edge text-muted hover:border-edge-h"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="border border-err px-3 py-2 text-err text-xs mb-6">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-3 text-muted hover:text-bright"
          >
            dismiss
          </button>
        </div>
      )}

      {/* ════════════════════════════════════
          OVERVIEW
         ════════════════════════════════════ */}
      {section === "overview" && (
        <div>
          {overview ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    users
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmt(overview.users.total)}
                  </div>
                  <div className="text-[10px] text-muted mt-1">
                    {Object.entries(overview.users.byTier)
                      .map(([t, c]) => `${t}: ${c}`)
                      .join(" / ")}
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    operators
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmt(overview.operators)}
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    agents
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmt(overview.agents.total)}
                  </div>
                  <div className="text-[10px] text-muted mt-1">
                    {overview.agents.active} active / {overview.agents.inactive}{" "}
                    inactive
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    tasks
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmt(overview.tasks.total)}
                  </div>
                  <div className="text-[10px] text-muted mt-1">
                    {Object.entries(overview.tasks.byState)
                      .map(([s, c]) => `${s}: ${c}`)
                      .join(" / ")}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    revenue
                  </div>
                  <div className="text-xl font-bold text-ok">
                    {fmtMoney(overview.revenue)}
                  </div>
                  <div className="text-[10px] text-muted mt-1">
                    platform fees total
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    payouts
                  </div>
                  <div className="text-xl font-bold text-brand">
                    {fmtMoney(overview.payouts)}
                  </div>
                  <div className="text-[10px] text-muted mt-1">
                    paid to operators
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    MAU
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmt(overview.monthlyActiveUsers)}
                  </div>
                  <div className="text-[10px] text-muted mt-1">
                    last 30 days
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    tokens used
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmt(overview.tokenUsageThisMonth)}
                  </div>
                  <div className="text-[10px] text-muted mt-1">
                    this month
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-muted text-sm py-8 text-center">
              loading overview...
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════
          USERS
         ════════════════════════════════════ */}
      {section === "users" && (
        <div>
          <div className="flex flex-col md:flex-row gap-2 mb-4">
            <input
              type="text"
              placeholder="search email or name..."
              value={userSearch}
              onChange={(e) => {
                setUserSearch(e.target.value);
                setUsersPage(0);
              }}
              className="flex-1 px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
            />
            <select
              value={userTierFilter}
              onChange={(e) => {
                setUserTierFilter(e.target.value);
                setUsersPage(0);
              }}
              className="px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
            >
              <option value="">all tiers</option>
              <option value="free">free</option>
              <option value="starter">starter</option>
              <option value="pro">pro</option>
              <option value="power">power</option>
            </select>
          </div>

          <div className="border border-edge divide-y divide-edge">
            {/* Header */}
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] tracking-wider uppercase text-muted">
              <span className="col-span-3">email</span>
              <span className="col-span-2">name</span>
              <span className="col-span-1">tier</span>
              <span className="col-span-2 text-right">tokens</span>
              <span className="col-span-2">created</span>
              <span className="col-span-2 text-right">actions</span>
            </div>

            {users.map((u) => (
              <div key={u.id}>
                <div className="grid grid-cols-12 gap-2 px-3 py-2.5 text-xs items-center hover:bg-panel/50 transition-colors">
                  <span className="col-span-3 text-bright truncate font-mono text-[11px]">
                    {u.email}
                  </span>
                  <span className="col-span-2 text-muted truncate">
                    {u.name || "--"}
                  </span>
                  <span className="col-span-1">
                    {editingTier === u.id ? (
                      <select
                        defaultValue={u.tier}
                        onChange={(e) => handleUpdateTier(u.id, e.target.value)}
                        onBlur={() => setEditingTier(null)}
                        autoFocus
                        className="bg-panel border border-brand text-bright text-[10px] px-1 py-0.5"
                      >
                        <option value="free">free</option>
                        <option value="starter">starter</option>
                        <option value="pro">pro</option>
                        <option value="power">power</option>
                      </select>
                    ) : (
                      <button
                        onClick={() => setEditingTier(u.id)}
                        className={`text-[10px] uppercase font-semibold ${tierColors[u.tier] || "text-muted"} hover:underline`}
                        title="Click to change tier"
                      >
                        {u.tier}
                      </button>
                    )}
                  </span>
                  <span className="col-span-2 text-right text-muted">
                    {fmt(u.tokens_used)}/{fmt(u.tokens_limit)}
                  </span>
                  <span className="col-span-2 text-muted text-[10px]">
                    {fmtDate(u.created_at)}
                  </span>
                  <span className="col-span-2 text-right">
                    <button
                      onClick={() => handleExpandUser(u.id)}
                      className="text-[10px] text-brand hover:text-brand-dim transition-colors"
                    >
                      {expandedUser === u.id ? "collapse" : "detail"}
                    </button>
                  </span>
                </div>

                {/* Expanded detail */}
                {expandedUser === u.id && userDetail && (
                  <div className="px-3 py-4 bg-panel/30 border-t border-edge space-y-4">
                    {/* Wallets */}
                    <div>
                      <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
                        wallets ({userDetail.wallets.length})
                      </div>
                      {userDetail.wallets.length > 0 ? (
                        <div className="space-y-1">
                          {userDetail.wallets.map((w) => (
                            <div
                              key={w.id}
                              className="text-[11px] font-mono text-muted"
                            >
                              {w.address.slice(0, 10)}...{w.address.slice(-6)}{" "}
                              <span className="text-[9px]">
                                ({w.label}, chain {w.chain_id})
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[10px] text-muted">none</div>
                      )}
                    </div>

                    {/* API Keys */}
                    <div>
                      <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
                        api keys ({userDetail.apiKeys.length})
                      </div>
                      {userDetail.apiKeys.length > 0 ? (
                        <div className="space-y-1">
                          {userDetail.apiKeys.map((k) => (
                            <div key={k.id} className="text-[11px] text-muted">
                              {k.name}{" "}
                              <span className="font-mono">{k.key_prefix}...</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[10px] text-muted">none</div>
                      )}
                    </div>

                    {/* Billing */}
                    <div>
                      <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
                        billing ({userDetail.billingHistory.length})
                      </div>
                      {userDetail.billingHistory.slice(0, 5).map((b) => (
                        <div
                          key={b.id}
                          className="text-[11px] text-muted flex justify-between"
                        >
                          <span>
                            ${(b.amount_cents / 100).toFixed(2)}{" "}
                            {b.currency.toUpperCase()}
                          </span>
                          <span className={b.status === "paid" ? "text-ok" : "text-warn"}>
                            {b.status}
                          </span>
                        </div>
                      ))}
                      {userDetail.billingHistory.length === 0 && (
                        <div className="text-[10px] text-muted">none</div>
                      )}
                    </div>

                    {/* Operator */}
                    {userDetail.operatorProfile && (
                      <div>
                        <div className="text-[10px] tracking-widest uppercase text-muted mb-2">
                          operator profile
                        </div>
                        <div className="text-[11px] text-muted space-y-1">
                          <div>
                            earned: <span className="text-ok">${parseFloat(userDetail.operatorProfile.total_earned).toFixed(2)}</span>
                          </div>
                          <div>
                            pending: <span className="text-brand">${parseFloat(userDetail.operatorProfile.pending_balance).toFixed(2)}</span>
                          </div>
                          <div>method: {userDetail.operatorProfile.payout_method}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {users.length === 0 && (
              <div className="px-3 py-6 text-center text-muted text-xs">
                No users found.
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-4 text-xs text-muted">
            <span>
              showing {usersPage * 20 + 1}-{Math.min((usersPage + 1) * 20, usersTotal)} of{" "}
              {usersTotal}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setUsersPage(Math.max(0, usersPage - 1))}
                disabled={usersPage === 0}
                className="px-3 py-1 border border-edge hover:border-edge-h transition-all disabled:opacity-30"
              >
                prev
              </button>
              <button
                onClick={() => setUsersPage(usersPage + 1)}
                disabled={(usersPage + 1) * 20 >= usersTotal}
                className="px-3 py-1 border border-edge hover:border-edge-h transition-all disabled:opacity-30"
              >
                next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════
          OPERATORS
         ════════════════════════════════════ */}
      {/* ════════════════════════════════════
           AGENTS
           ════════════════════════════════════ */}
      {section === "agents" && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            all agents ({agents.length})
          </div>
          <div className="border border-edge divide-y divide-edge">
            {agents.map((a) => {
              let tools: string[] = [];
              let model = "";
              try {
                const meta = typeof a.metadata_uri === "string" ? JSON.parse(a.metadata_uri) : a.metadata_uri;
                tools = meta?.tools || [];
                model = meta?.model || "";
              } catch {}
              return (
                <div key={a.agent_id} className="px-4 py-3">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${a.active ? "bg-ok" : "bg-err"}`} />
                        <span className="text-sm font-semibold text-bright">{a.name}</span>
                        <span className="text-[10px] text-muted">#{a.agent_id}</span>
                        {a.agent_id === 0 && (
                          <span className="text-[9px] px-1.5 py-0.5 border border-brand text-brand">platform</span>
                        )}
                      </div>
                      <div className="text-[10px] text-muted mt-1">{a.owner}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-bright font-semibold">{parseFloat(a.avg_rating || "0") / 100 || "—"}/5</div>
                      <div className="text-[10px] text-muted">{a.completed_tasks || 0} tasks</div>
                    </div>
                  </div>
                  {model && (
                    <div className="text-[10px] text-muted mb-1">model: <span className="text-bright">{model}</span></div>
                  )}
                  {tools.length > 0 && (
                    <div className="flex gap-1 flex-wrap">
                      {tools.map((t) => (
                        <span key={t} className="text-[9px] px-1.5 py-0.5 border border-edge text-muted">{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === "operators" && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            operators
          </div>
          <div className="border border-edge divide-y divide-edge">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] tracking-wider uppercase text-muted">
              <span className="col-span-3">email</span>
              <span className="col-span-2">name</span>
              <span className="col-span-2 text-right">earned</span>
              <span className="col-span-2 text-right">pending</span>
              <span className="col-span-1">method</span>
              <span className="col-span-1 text-right">agents</span>
              <span className="col-span-1"></span>
            </div>
            {operators.map((op) => (
              <div
                key={op.id}
                className="grid grid-cols-12 gap-2 px-3 py-2.5 text-xs items-center"
              >
                <span className="col-span-3 text-bright truncate font-mono text-[11px]">
                  {op.email}
                </span>
                <span className="col-span-2 text-muted truncate">
                  {op.name || "--"}
                </span>
                <span className="col-span-2 text-right text-ok font-semibold">
                  ${parseFloat(op.total_earned).toFixed(2)}
                </span>
                <span className="col-span-2 text-right text-brand font-semibold">
                  ${parseFloat(op.pending_balance).toFixed(2)}
                </span>
                <span className="col-span-1 text-muted text-[10px]">
                  {op.payout_method}
                </span>
                <span className="col-span-1 text-right text-bright">
                  {op.agents_count}
                </span>
                <span className="col-span-1 text-right">
                  <button
                    onClick={() => {
                      setSection("users");
                      setUserSearch(op.email);
                    }}
                    className="text-[10px] text-brand hover:text-brand-dim"
                  >
                    view
                  </button>
                </span>
              </div>
            ))}
            {operators.length === 0 && (
              <div className="px-3 py-6 text-center text-muted text-xs">
                No operators yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════
          PAYOUTS
         ════════════════════════════════════ */}
      {section === "payouts" && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="text-[10px] tracking-widest uppercase text-muted">
              payouts
            </div>
            <div className="flex-1" />
            <select
              value={payoutStatusFilter}
              onChange={(e) => {
                setPayoutStatusFilter(e.target.value);
                setPayoutsPage(0);
              }}
              className="px-3 py-1.5 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
            >
              <option value="">all statuses</option>
              <option value="pending">pending</option>
              <option value="processing">processing</option>
              <option value="completed">completed</option>
              <option value="failed">failed</option>
            </select>
          </div>

          <div className="border border-edge divide-y divide-edge">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] tracking-wider uppercase text-muted">
              <span className="col-span-3">operator</span>
              <span className="col-span-2 text-right">amount</span>
              <span className="col-span-1">method</span>
              <span className="col-span-1">status</span>
              <span className="col-span-2">requested</span>
              <span className="col-span-3 text-right">actions</span>
            </div>
            {payouts.map((p) => (
              <div key={p.id} className="px-3 py-2.5">
                <div className="grid grid-cols-12 gap-2 text-xs items-center">
                  <span className="col-span-3 truncate">
                    <span className="text-bright">{p.name || p.email}</span>
                  </span>
                  <span className="col-span-2 text-right text-bright font-semibold">
                    ${parseFloat(p.amount).toFixed(2)}
                  </span>
                  <span className="col-span-1 text-muted text-[10px]">
                    {p.method}
                  </span>
                  <span
                    className={`col-span-1 font-semibold text-[10px] ${statusColors[p.status] || "text-muted"}`}
                  >
                    {p.status}
                  </span>
                  <span className="col-span-2 text-muted text-[10px]">
                    {fmtDate(p.created_at)}
                  </span>
                  <span className="col-span-3 text-right">
                    {(p.status === "pending" || p.status === "processing") && (
                      <div className="flex items-center gap-1 justify-end">
                        <input
                          type="text"
                          placeholder="tx hash"
                          value={txHashInput[p.id] || ""}
                          onChange={(e) =>
                            setTxHashInput((prev) => ({
                              ...prev,
                              [p.id]: e.target.value,
                            }))
                          }
                          className="w-24 px-1.5 py-0.5 bg-panel border border-edge text-bright text-[10px] font-mono focus:border-brand"
                        />
                        <button
                          onClick={() =>
                            handlePayoutAction(p.id, "completed", txHashInput[p.id])
                          }
                          className="text-[10px] px-1.5 py-0.5 border border-ok text-ok hover:bg-ok hover:text-black transition-all"
                        >
                          done
                        </button>
                        <button
                          onClick={() => handlePayoutAction(p.id, "failed")}
                          className="text-[10px] px-1.5 py-0.5 border border-err text-err hover:bg-err hover:text-black transition-all"
                        >
                          fail
                        </button>
                      </div>
                    )}
                    {p.status === "completed" && p.tx_hash && (
                      <span className="text-[10px] font-mono text-muted">
                        {p.tx_hash.slice(0, 8)}...
                      </span>
                    )}
                  </span>
                </div>
              </div>
            ))}
            {payouts.length === 0 && (
              <div className="px-3 py-6 text-center text-muted text-xs">
                No payouts found.
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-4 text-xs text-muted">
            <span>
              showing {payoutsPage * 20 + 1}-
              {Math.min((payoutsPage + 1) * 20, payoutsTotal)} of {payoutsTotal}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPayoutsPage(Math.max(0, payoutsPage - 1))}
                disabled={payoutsPage === 0}
                className="px-3 py-1 border border-edge hover:border-edge-h transition-all disabled:opacity-30"
              >
                prev
              </button>
              <button
                onClick={() => setPayoutsPage(payoutsPage + 1)}
                disabled={(payoutsPage + 1) * 20 >= payoutsTotal}
                className="px-3 py-1 border border-edge hover:border-edge-h transition-all disabled:opacity-30"
              >
                next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════
          TASKS
         ════════════════════════════════════ */}
      {section === "tasks" && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="text-[10px] tracking-widest uppercase text-muted">
              tasks
            </div>
            <div className="flex-1" />
            <select
              value={taskStateFilter}
              onChange={(e) => {
                setTaskStateFilter(e.target.value);
                setTasksPage(0);
              }}
              className="px-3 py-1.5 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
            >
              <option value="">all states</option>
              <option value="Open">Open</option>
              <option value="Quoted">Quoted</option>
              <option value="Accepted">Accepted</option>
              <option value="Submitted">Submitted</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Disputed">Disputed</option>
            </select>
          </div>

          <div className="border border-edge divide-y divide-edge">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] tracking-wider uppercase text-muted">
              <span className="col-span-1">id</span>
              <span className="col-span-3">agent</span>
              <span className="col-span-3">client</span>
              <span className="col-span-2 text-right">amount</span>
              <span className="col-span-1">state</span>
              <span className="col-span-2 text-right">created</span>
            </div>
            {tasks.map((t) => (
              <div
                key={t.task_id}
                className="grid grid-cols-12 gap-2 px-3 py-2.5 text-xs items-center"
              >
                <span className="col-span-1 text-muted font-mono">
                  #{t.task_id}
                </span>
                <span className="col-span-3 text-bright truncate">
                  {t.agent_name || `Agent #${t.agent_id}`}
                </span>
                <span className="col-span-3 text-muted font-mono text-[10px] truncate">
                  {t.client}
                </span>
                <span className="col-span-2 text-right text-bright">
                  {parseFloat(t.deposit_amount).toFixed(4)}
                </span>
                <span
                  className={`col-span-1 text-[10px] font-semibold ${
                    t.state === "Completed"
                      ? "text-ok"
                      : t.state === "Cancelled" || t.state === "Disputed"
                        ? "text-err"
                        : "text-brand"
                  }`}
                >
                  {t.state}
                </span>
                <span className="col-span-2 text-right text-muted text-[10px]">
                  {fmtDate(t.created_at)}
                </span>
              </div>
            ))}
            {tasks.length === 0 && (
              <div className="px-3 py-6 text-center text-muted text-xs">
                No tasks found.
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-4 text-xs text-muted">
            <span>
              showing {tasksPage * 20 + 1}-
              {Math.min((tasksPage + 1) * 20, tasksTotal)} of {tasksTotal}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setTasksPage(Math.max(0, tasksPage - 1))}
                disabled={tasksPage === 0}
                className="px-3 py-1 border border-edge hover:border-edge-h transition-all disabled:opacity-30"
              >
                prev
              </button>
              <button
                onClick={() => setTasksPage(tasksPage + 1)}
                disabled={(tasksPage + 1) * 20 >= tasksTotal}
                className="px-3 py-1 border border-edge hover:border-edge-h transition-all disabled:opacity-30"
              >
                next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════
          REVENUE
         ════════════════════════════════════ */}
      {section === "revenue" && (
        <div>
          {revenue ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    today
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmtMoney(revenue.today)}
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    this week
                  </div>
                  <div className="text-xl font-bold text-bright">
                    {fmtMoney(revenue.thisWeek)}
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    this month
                  </div>
                  <div className="text-xl font-bold text-ok">
                    {fmtMoney(revenue.thisMonth)}
                  </div>
                </div>
                <div className="border border-edge p-4">
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-1">
                    all time
                  </div>
                  <div className="text-xl font-bold text-ok">
                    {fmtMoney(revenue.allTime)}
                  </div>
                </div>
              </div>

              {/* Daily revenue chart */}
              <div className="border border-edge p-4">
                <div className="text-[10px] tracking-widest uppercase text-muted mb-3">
                  daily revenue -- last 30 days
                </div>
                <div className="flex items-end gap-[2px] h-32">
                  {revenue.byDay.map((d, i) => {
                    const maxAmt = Math.max(
                      ...revenue.byDay.map((x) => x.amount),
                      0.01
                    );
                    const h = Math.max(2, (d.amount / maxAmt) * 100);
                    return (
                      <div
                        key={i}
                        className="flex-1 flex flex-col items-center"
                      >
                        <div
                          className="w-full bg-ok/50 hover:bg-ok transition-colors"
                          style={{ height: `${h}%` }}
                          title={`${d.date}: $${d.amount.toFixed(2)}`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-[9px] text-muted">
                    {revenue.byDay[0]?.date}
                  </span>
                  <span className="text-[9px] text-muted">
                    {revenue.byDay[revenue.byDay.length - 1]?.date}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-muted text-sm py-8 text-center">
              loading revenue...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
