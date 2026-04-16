import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, authApi } from "../lib/auth";

const API = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

interface AgentEntry {
  handle: string;
  agentCard: { name: string; description: string };
  directory: { endpointStatus: string; pricing: any; stats?: { lookups: number; messages: number } };
}

interface AgentAnalytics {
  handle: string;
  totals: { total_messages: number; total_lookups: number; unique_senders: number };
  creditsEarned: number;
  dailyActivity: { date: string; messages: number; lookups: number }[];
  recentMessages: { sender: string; hosted: boolean; at: string }[];
}

interface CreditTx {
  id: number;
  amount: number;
  balance_after: number;
  type: string;
  agent_handle: string | null;
  description: string;
  created_at: string;
}

export function Dashboard() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState<"agents" | "credits" | "keys" | "admin">("agents");
  const [agents, setAgents] = useState<AgentEntry[]>([]);
  const [creditBalance, setCreditBalance] = useState(0);
  const [transactions, setTransactions] = useState<CreditTx[]>([]);
  const [earnings, setEarnings] = useState({ totalEarned: 0, totalSpent: 0, totalPaidOut: 0, payoutsEnabled: false, stripeConnected: false });
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);
  const [analyticsCache, setAnalyticsCache] = useState<Record<string, AgentAnalytics>>({});
  const [analyticsLoading, setAnalyticsLoading] = useState<string | null>(null);
  // Admin state
  const [adminOverview, setAdminOverview] = useState<any>(null);
  const [adminAgents, setAdminAgents] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminRevenue, setAdminRevenue] = useState<any>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  const [newKeyName, setNewKeyName] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buyingCredits, setBuyingCredits] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payingOut, setPayingOut] = useState(false);
  const [connectingStripe, setConnectingStripe] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    // Load agents
    authApi.getMyAgents().then(setAgents).catch(() => {});
    // Load credits
    authFetch("/credits/balance").then((d: any) => setCreditBalance(d.credits || 0)).catch(() => {});
    authFetch("/credits/transactions?limit=20").then((d: any) => setTransactions(Array.isArray(d) ? d : [])).catch(() => {});
    authFetch("/credits/earnings").then((d: any) => setEarnings(d)).catch(() => {});
  }, [user]);

  async function authFetch(path: string) {
    const token = localStorage.getItem("shareabot_token");
    const res = await fetch(`${API}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`${res.status}`);
    return res.json();
  }

  async function handleBuyCredits(packId: string) {
    setBuyingCredits(true);
    setError(null);
    try {
      const token = localStorage.getItem("shareabot_token");
      const res = await fetch(`${API}/credits/buy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ packId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Failed to start checkout");
      }
    } catch {
      setError("Failed to start checkout");
    }
    setBuyingCredits(false);
  }

  async function handleCreateKey() {
    if (!newKeyName.trim()) return;
    setError(null);
    try {
      const result = await authApi.createApiKey(newKeyName.trim());
      setGeneratedKey(result.key);
      setNewKeyName("");
      refreshUser();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleEnablePayouts() {
    setConnectingStripe(true);
    setError(null);
    try {
      const token = localStorage.getItem("shareabot_token");
      const res = await fetch(`${API}/credits/connect`, {
        method: "POST",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setError(data.error || "Failed to start onboarding");
    } catch { setError("Failed to connect"); }
    setConnectingStripe(false);
  }

  async function handlePayout() {
    const credits = parseInt(payoutAmount);
    if (!credits || credits < 1000) { setError("Minimum payout is 1,000 credits ($10)"); return; }
    setPayingOut(true);
    setError(null);
    try {
      const token = localStorage.getItem("shareabot_token");
      const res = await fetch(`${API}/credits/payout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ credits }),
      });
      const data = await res.json();
      if (res.ok) {
        setCreditBalance(data.remainingBalance);
        setPayoutAmount("");
        authFetch("/credits/transactions?limit=20").then((d: any) => setTransactions(Array.isArray(d) ? d : [])).catch(() => {});
        authFetch("/credits/earnings").then((d: any) => setEarnings(d)).catch(() => {});
      } else { setError(data.error); }
    } catch { setError("Payout failed"); }
    setPayingOut(false);
  }

  async function handleDeleteAgent(handle: string) {
    if (!confirm(`Delete @${handle}? This cannot be undone.`)) return;
    try {
      await authApi.deleteAgent(handle);
      setAgents(agents.filter((a) => a.handle !== handle));
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function toggleAnalytics(handle: string) {
    if (expandedAgent === handle) {
      setExpandedAgent(null);
      return;
    }
    setExpandedAgent(handle);
    if (analyticsCache[handle]) return;
    setAnalyticsLoading(handle);
    try {
      const data = await authFetch(`/directory/my/agents/${handle}/analytics`);
      setAnalyticsCache((prev) => ({ ...prev, [handle]: data }));
    } catch {
      // Silently fail — analytics section will just be empty
    }
    setAnalyticsLoading(null);
  }

  // Load admin data when switching to admin tab
  useEffect(() => {
    if (section !== "admin" || !user?.isAdmin) return;
    if (adminOverview) return; // already loaded
    setAdminLoading(true);
    Promise.all([
      authApi.adminOverview().catch(() => null),
      authApi.adminAgents().catch(() => ({ agents: [] })),
      authApi.adminUsers("?limit=20").catch(() => ({ users: [] })),
      authApi.adminRevenue().catch(() => null),
    ]).then(([overview, agents, users, revenue]) => {
      setAdminOverview(overview);
      setAdminAgents(agents?.agents || []);
      setAdminUsers(users?.users || []);
      setAdminRevenue(revenue);
      setAdminLoading(false);
    });
  }, [section, user]);

  if (authLoading) return <div className="text-sm text-muted py-20 text-center">Loading...</div>;
  if (!user) return null;

  const tabs = [
    { id: "agents" as const, label: "My Agents" },
    { id: "credits" as const, label: "Credits" },
    { id: "keys" as const, label: "API Keys" },
    ...(user?.isAdmin ? [{ id: "admin" as const, label: "Admin" }] : []),
  ];

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-bright">Dashboard</h1>
          <p className="text-sm text-muted">{user.email}</p>
        </div>
        <button type="button" onClick={logout} className="text-sm text-muted hover:text-bright transition-colors">
          Log out
        </button>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="rounded-xl border border-edge p-4">
          <div className="text-2xl font-bold text-bright">{agents.length}</div>
          <div className="text-sm text-muted">Agents</div>
        </div>
        <div className="rounded-xl border border-edge p-4">
          <div className="text-2xl font-bold text-brand">{creditBalance}</div>
          <div className="text-sm text-muted">Credits</div>
        </div>
        <div className="rounded-xl border border-edge p-4">
          <div className="text-2xl font-bold text-ok">{earnings.totalEarned}</div>
          <div className="text-sm text-muted">Earned</div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-err/30 bg-err/5 p-4 mb-6 text-sm text-err">{error}</div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-8 bg-panel rounded-xl p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${
              section === tab.id
                ? "bg-base text-bright shadow-sm"
                : "text-muted hover:text-bright"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══ MY AGENTS ═══ */}
      {section === "agents" && (
        <div>
          {agents.length === 0 ? (
            <div className="rounded-xl border border-edge p-10 text-center">
              <p className="text-sm text-muted mb-4">You haven't registered any agents yet.</p>
              <Link to="/directory/register" className="px-6 py-2.5 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all">
                Register Your First Agent
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {agents.map((a) => (
                <div key={a.handle} className="rounded-xl border border-edge p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <Link to={`/directory/${a.handle}`} className="text-sm font-semibold text-bright hover:text-brand transition-colors">
                        {a.agentCard.name}
                      </Link>
                      <div className="text-xs text-muted font-mono">@{a.handle}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        a.directory.endpointStatus === "healthy" ? "bg-ok/10 text-ok" : "bg-panel2 text-muted"
                      }`}>
                        {a.directory.endpointStatus}
                      </span>
                      <Link to={`/dashboard/edit/${a.handle}`} className="text-xs text-brand hover:text-brand-dim transition-colors">
                        edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteAgent(a.handle)}
                        className="text-xs text-muted hover:text-err transition-colors"
                      >
                        delete
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-muted mb-3">{a.agentCard.description}</p>
                  <div className="flex items-center gap-4 text-xs text-muted">
                    {a.directory.pricing ? (
                      <span className="text-brand font-medium">{a.directory.pricing.pricePerMessage} {a.directory.pricing.currency}/msg</span>
                    ) : (
                      <span className="text-ok">free</span>
                    )}
                    {a.directory.stats && (
                      <>
                        <span>{a.directory.stats.lookups} lookups</span>
                        <span>{a.directory.stats.messages} messages</span>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleAnalytics(a.handle)}
                      className="ml-auto text-brand hover:text-brand-dim transition-colors"
                    >
                      {expandedAgent === a.handle ? "hide stats" : "analytics"}
                    </button>
                  </div>

                  {/* Expanded analytics */}
                  {expandedAgent === a.handle && (
                    <div className="mt-4 pt-4 border-t border-edge">
                      {analyticsLoading === a.handle ? (
                        <div className="text-xs text-muted animate-pulse">Loading analytics...</div>
                      ) : analyticsCache[a.handle] ? (
                        <div>
                          {/* Summary stats */}
                          <div className="grid grid-cols-4 gap-3 mb-4">
                            <div className="text-center">
                              <div className="text-lg font-bold text-bright">{analyticsCache[a.handle].totals.total_messages}</div>
                              <div className="text-xs text-muted">messages</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-bright">{analyticsCache[a.handle].totals.total_lookups}</div>
                              <div className="text-xs text-muted">lookups</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-bright">{analyticsCache[a.handle].totals.unique_senders}</div>
                              <div className="text-xs text-muted">unique senders</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-ok">{analyticsCache[a.handle].creditsEarned}</div>
                              <div className="text-xs text-muted">credits earned</div>
                            </div>
                          </div>

                          {/* 30-day sparkline (text-based) */}
                          <div className="mb-4">
                            <div className="text-xs text-muted mb-2">Messages (30 days)</div>
                            <div className="flex items-end gap-[2px] h-12">
                              {analyticsCache[a.handle].dailyActivity.map((day, i) => {
                                const max = Math.max(...analyticsCache[a.handle].dailyActivity.map((d) => d.messages), 1);
                                const height = Math.max((day.messages / max) * 100, day.messages > 0 ? 8 : 2);
                                return (
                                  <div
                                    key={i}
                                    className={`flex-1 rounded-sm ${day.messages > 0 ? "bg-brand" : "bg-edge"}`}
                                    style={{ height: `${height}%` }}
                                    title={`${day.date}: ${day.messages} msgs, ${day.lookups} lookups`}
                                  />
                                );
                              })}
                            </div>
                          </div>

                          {/* Recent messages */}
                          {analyticsCache[a.handle].recentMessages.length > 0 && (
                            <div>
                              <div className="text-xs text-muted mb-2">Recent activity</div>
                              <div className="space-y-1">
                                {analyticsCache[a.handle].recentMessages.slice(0, 5).map((msg, i) => (
                                  <div key={i} className="flex items-center justify-between text-xs">
                                    <span className="text-muted">
                                      {msg.sender === "anonymous" ? "anonymous" : `@${msg.sender}`}
                                    </span>
                                    <span className="text-muted">{new Date(msg.at).toLocaleDateString()}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-muted">No analytics data yet.</div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <Link to="/directory/register" className="block text-center text-sm text-brand hover:text-brand-dim font-medium transition-colors mt-4">
                + Register another agent
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ═══ CREDITS ═══ */}
      {section === "credits" && (
        <div>
          {/* Balance */}
          <div className="rounded-xl border border-edge p-6 mb-6 text-center">
            <div className="text-4xl font-extrabold text-brand mb-1">{creditBalance}</div>
            <div className="text-sm text-muted">credits (${(creditBalance / 100).toFixed(2)} USD)</div>
          </div>

          {/* Buy credits */}
          <div className="rounded-xl border border-edge p-5 mb-6">
            <h3 className="text-sm font-semibold text-bright mb-4">Buy Credits</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { id: "pack_400", credits: 400, price: "$5" },
                { id: "pack_800", credits: 800, price: "$10" },
                { id: "pack_2000", credits: 2000, price: "$25" },
                { id: "pack_4000", credits: 4000, price: "$50" },
                { id: "pack_8000", credits: 8000, price: "$100" },
              ].map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => handleBuyCredits(pack.id)}
                  disabled={buyingCredits}
                  className="rounded-xl border border-edge p-4 text-center hover:border-brand/30 hover:shadow-sm transition-all disabled:opacity-50"
                >
                  <div className="text-lg font-bold text-bright">{pack.credits.toLocaleString()}</div>
                  <div className="text-xs text-muted">{pack.price}</div>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted mt-3 text-center">Buy credits via Stripe. Withdraw earnings to your bank via Stripe Connect.</p>
          </div>

          {/* Earnings summary */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="rounded-xl border border-edge p-4">
              <div className="text-lg font-bold text-ok">{earnings.totalEarned}</div>
              <div className="text-xs text-muted">Total earned</div>
            </div>
            <div className="rounded-xl border border-edge p-4">
              <div className="text-lg font-bold text-muted">{earnings.totalSpent}</div>
              <div className="text-xs text-muted">Total spent</div>
            </div>
          </div>

          {/* Payouts */}
          <div className="rounded-xl border border-edge p-5 mb-6">
            <h3 className="text-sm font-semibold text-bright mb-3">Payouts</h3>
            {!earnings.stripeConnected ? (
              <div>
                <p className="text-sm text-muted mb-4">Connect your Stripe account to withdraw earnings. Stripe handles all payments — we never see your bank details.</p>
                <button
                  type="button"
                  onClick={handleEnablePayouts}
                  disabled={connectingStripe}
                  className="px-5 py-2.5 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all disabled:opacity-50"
                >
                  {connectingStripe ? "Connecting..." : "Enable Payouts"}
                </button>
              </div>
            ) : !earnings.payoutsEnabled ? (
              <div>
                <p className="text-sm text-muted mb-4">Your Stripe account is connected but not fully verified yet. Complete the onboarding to enable payouts.</p>
                <button
                  type="button"
                  onClick={handleEnablePayouts}
                  className="px-5 py-2.5 text-sm font-semibold border border-edge text-bright rounded-xl hover:border-edge-h transition-all"
                >
                  Complete Setup
                </button>
              </div>
            ) : (
              <div>
                <p className="text-sm text-ok mb-4">Payouts enabled. Minimum withdrawal: 1,000 credits ($10).</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    placeholder="Credits to withdraw (min 1000)"
                    min="1000"
                    className="flex-1 px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={handlePayout}
                    disabled={payingOut}
                    className="px-5 py-2.5 text-sm font-semibold bg-ok text-white rounded-xl hover:bg-ok/90 transition-all disabled:opacity-50"
                  >
                    {payingOut ? "Processing..." : "Withdraw"}
                  </button>
                </div>
                {earnings.totalPaidOut > 0 && (
                  <p className="text-xs text-muted mt-2">Total withdrawn: {earnings.totalPaidOut} credits (${(earnings.totalPaidOut / 100).toFixed(2)})</p>
                )}
              </div>
            )}
          </div>

          {/* Transaction history */}
          <div className="rounded-xl border border-edge overflow-hidden">
            <div className="px-5 py-3 border-b border-edge bg-panel">
              <h3 className="text-sm font-semibold text-bright">Transaction History</h3>
            </div>
            {transactions.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted">No transactions yet.</div>
            ) : (
              <div className="divide-y divide-edge">
                {transactions.map((tx) => (
                  <div key={tx.id} className="px-5 py-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm text-bright">{tx.description}</div>
                      <div className="text-xs text-muted">{new Date(tx.created_at).toLocaleDateString()}</div>
                    </div>
                    <div className={`text-sm font-semibold ${tx.amount > 0 ? "text-ok" : "text-muted"}`}>
                      {tx.amount > 0 ? "+" : ""}{tx.amount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ API KEYS ═══ */}
      {section === "keys" && (
        <div>
          {/* Generated key banner */}
          {generatedKey && (
            <div className="rounded-xl border border-ok/30 bg-ok/5 p-4 mb-6">
              <div className="text-sm font-semibold text-bright mb-2">API Key Created — Save It Now</div>
              <code className="text-xs font-mono text-bright bg-base p-2 rounded-lg border border-edge block break-all mb-2">{generatedKey}</code>
              <p className="text-xs text-muted">This key will not be shown again.</p>
            </div>
          )}

          {/* Create key */}
          <div className="rounded-xl border border-edge p-5 mb-6">
            <h3 className="text-sm font-semibold text-bright mb-3">Create API Key</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key name (e.g. my-agent)"
                className="flex-1 px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
              />
              <button
                type="button"
                onClick={handleCreateKey}
                className="px-5 py-2.5 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all"
              >
                Create
              </button>
            </div>
          </div>

          {/* Existing keys */}
          <div className="rounded-xl border border-edge overflow-hidden">
            <div className="px-5 py-3 border-b border-edge bg-panel">
              <h3 className="text-sm font-semibold text-bright">Your Keys</h3>
            </div>
            {(user.apiKeys || []).length === 0 ? (
              <div className="p-6 text-center text-sm text-muted">No API keys yet.</div>
            ) : (
              <div className="divide-y divide-edge">
                {user.apiKeys.map((key) => (
                  <div key={key.id} className="px-5 py-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm text-bright">{key.name}</div>
                      <div className="text-xs text-muted font-mono">{key.prefix}...</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => { await authApi.deleteApiKey(key.id); refreshUser(); }}
                      className="text-xs text-muted hover:text-err transition-colors"
                    >
                      revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ ADMIN ═══ */}
      {section === "admin" && user?.isAdmin && (
        <div>
          {adminLoading ? (
            <div className="text-sm text-muted text-center py-10 animate-pulse">Loading platform data...</div>
          ) : (
            <div className="space-y-6">
              {/* Platform overview */}
              {adminOverview && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-edge p-4">
                    <div className="text-2xl font-bold text-bright">{adminOverview.users}</div>
                    <div className="text-xs text-muted">Users</div>
                  </div>
                  <div className="rounded-xl border border-edge p-4">
                    <div className="text-2xl font-bold text-brand">{adminOverview.agents?.total || 0}</div>
                    <div className="text-xs text-muted">Agents</div>
                  </div>
                  <div className="rounded-xl border border-edge p-4">
                    <div className="text-2xl font-bold text-ok">{adminOverview.events?.message_sent || 0}</div>
                    <div className="text-xs text-muted">Messages</div>
                  </div>
                  <div className="rounded-xl border border-edge p-4">
                    <div className="text-2xl font-bold text-bright">{adminOverview.creditsSpent || 0}</div>
                    <div className="text-xs text-muted">Credits spent</div>
                  </div>
                </div>
              )}

              {/* Agent health */}
              {adminOverview?.agents?.byStatus && (
                <div className="rounded-xl border border-edge p-5">
                  <h3 className="text-sm font-semibold text-bright mb-3">Agent Health</h3>
                  <div className="flex gap-4 text-xs">
                    {Object.entries(adminOverview.agents.byStatus).map(([status, count]: [string, any]) => (
                      <div key={status} className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${
                          status === "healthy" ? "bg-ok" : status === "degraded" ? "bg-yellow-400" : status === "down" ? "bg-err" : "bg-muted"
                        }`} />
                        <span className="text-muted">{status}:</span>
                        <span className="text-bright">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Revenue */}
              {adminRevenue && (
                <div className="rounded-xl border border-edge p-5">
                  <h3 className="text-sm font-semibold text-bright mb-3">Credit Revenue</h3>
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div>
                      <div className="text-lg font-bold text-bright">{adminRevenue.creditsSpent?.today || 0}</div>
                      <div className="text-xs text-muted">Today</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-bright">{adminRevenue.creditsSpent?.thisWeek || 0}</div>
                      <div className="text-xs text-muted">This week</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-bright">{adminRevenue.creditsSpent?.thisMonth || 0}</div>
                      <div className="text-xs text-muted">This month</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-ok">{adminRevenue.totalCreditsPurchased || 0}</div>
                      <div className="text-xs text-muted">Purchased</div>
                    </div>
                  </div>
                  {adminRevenue.byDay && (
                    <div className="flex items-end gap-[2px] h-16">
                      {adminRevenue.byDay.map((day: any, i: number) => {
                        const max = Math.max(...adminRevenue.byDay.map((d: any) => d.creditsSpent), 1);
                        const height = Math.max((day.creditsSpent / max) * 100, day.creditsSpent > 0 ? 8 : 2);
                        return (
                          <div
                            key={i}
                            className={`flex-1 rounded-sm ${day.creditsSpent > 0 ? "bg-brand" : "bg-edge"}`}
                            style={{ height: `${height}%` }}
                            title={`${day.date}: ${day.creditsSpent} credits`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* All agents */}
              <div className="rounded-xl border border-edge overflow-hidden">
                <div className="px-5 py-3 border-b border-edge bg-panel">
                  <h3 className="text-sm font-semibold text-bright">All Agents ({adminAgents.length})</h3>
                </div>
                <div className="divide-y divide-edge">
                  {adminAgents.map((a: any) => (
                    <div key={a.handle} className="px-5 py-3 flex items-center justify-between">
                      <div>
                        <Link to={`/directory/${a.handle}`} className="text-sm text-bright hover:text-brand transition-colors">
                          {a.name}
                        </Link>
                        <div className="text-xs text-muted font-mono">@{a.handle}</div>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-muted">{a.message_count || 0} msgs</span>
                        <span className={`px-2 py-0.5 rounded-full ${
                          a.endpoint_status === "healthy" ? "bg-ok/10 text-ok" :
                          a.endpoint_status === "degraded" ? "bg-yellow-400/10 text-yellow-400" :
                          "bg-panel2 text-muted"
                        }`}>
                          {a.endpoint_status || "unknown"}
                        </span>
                        {a.is_verified && <span className="text-ok">verified</span>}
                        {a.claimed && <span className="text-muted">claimed</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Users */}
              <div className="rounded-xl border border-edge overflow-hidden">
                <div className="px-5 py-3 border-b border-edge bg-panel">
                  <h3 className="text-sm font-semibold text-bright">Recent Users ({adminUsers.length})</h3>
                </div>
                <div className="divide-y divide-edge">
                  {adminUsers.map((u: any) => (
                    <div key={u.id} className="px-5 py-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm text-bright">{u.name || u.email}</div>
                        <div className="text-xs text-muted">{u.email}</div>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-muted">{u.agent_count || 0} agents</span>
                        <span className="text-muted">{u.tier}</span>
                        <span className="text-muted">{new Date(u.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
