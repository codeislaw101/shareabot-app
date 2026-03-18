import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, authApi, type Usage, type Invoice } from "../lib/auth";
import { api, type Task } from "../lib/api";
import { TaskRow } from "../components/TaskRow";
import { WalletButton } from "../components/WalletButton";
import { useWeb3 } from "../lib/web3";

const TIER_LABELS: Record<string, string> = {
  free: "free",
  starter: "starter",
  pro: "pro",
  power: "power",
};

const TIER_COLORS: Record<string, string> = {
  free: "border-edge text-muted",
  starter: "border-info text-info",
  pro: "border-brand text-brand",
  power: "border-ok text-ok",
};

export function Dashboard() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { address: web3Address, isConnected: web3Connected } = useWeb3();

  const [usage, setUsage] = useState<Usage | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [walletAddr, setWalletAddr] = useState("");
  const [walletLabel, setWalletLabel] = useState("");
  const [walletChain, setWalletChain] = useState("1");
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [section, setSection] = useState<"usage" | "tasks" | "keys" | "wallets" | "billing">("usage");

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [authLoading, user, navigate]);

  // Load data
  useEffect(() => {
    if (!user) return;
    authApi.getUsage().then(setUsage).catch(() => {});
    authApi.getInvoices().then(setInvoices).catch(() => {});
  }, [user]);

  // Auto-add connected web3 wallet to user account
  useEffect(() => {
    if (!user || !web3Connected || !web3Address) return;
    const alreadyLinked = user.wallets?.some(
      (w) => w.address.toLowerCase() === web3Address.toLowerCase()
    );
    if (alreadyLinked) return;
    authApi.addWallet(web3Address, 137, "browser wallet").then(() => refreshUser()).catch(() => {});
  }, [user, web3Connected, web3Address, refreshUser]);

  // Load tasks from first connected wallet
  useEffect(() => {
    if (!user?.wallets?.length) return;
    const addr = user.wallets[0].address;
    api.getClientTasks(addr).then(setTasks).catch(() => {});
  }, [user]);

  if (authLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center text-muted text-sm">
        loading...
      </div>
    );
  }

  if (!user) return null;

  const activeTasks = tasks.filter(
    (t) => !["Completed", "Cancelled", "Expired", "Resolved"].includes(t.state)
  );
  const completedCount = tasks.filter((t) => t.state === "Completed").length;

  const tierLabel = TIER_LABELS[user.tier] || user.tier;
  const tierColor = TIER_COLORS[user.tier] || "border-edge text-muted";

  const usagePct = usage && usage.tokensUsed != null && usage.tokensLimit
    ? Math.min(100, Math.round(((usage.tokensUsed ?? 0) / (usage.tokensLimit || 1)) * 100))
    : 0;

  async function handleCreateKey() {
    if (!newKeyName.trim()) return;
    setError(null);
    try {
      const res = await authApi.createApiKey(newKeyName.trim());
      setGeneratedKey(res.key);
      setNewKeyName("");
      await refreshUser();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleDeleteKey(id: string) {
    setError(null);
    try {
      await authApi.deleteApiKey(id);
      await refreshUser();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleAddWallet() {
    if (!walletAddr.trim()) return;
    setError(null);
    try {
      await authApi.addWallet(walletAddr.trim(), parseInt(walletChain), walletLabel.trim() || "default");
      setWalletAddr("");
      setWalletLabel("");
      setShowAddWallet(false);
      await refreshUser();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleRemoveWallet(id: string) {
    setError(null);
    try {
      await authApi.removeWallet(id);
      await refreshUser();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleApproveTask(taskId: number) {
    setError(null);
    try {
      const token = localStorage.getItem("shareabot_token");
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/tasks/${taskId}/approve`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to approve task");
      }
      // Refresh tasks
      if (user?.wallets?.length) {
        const addr = user.wallets[0].address;
        api.getClientTasks(addr).then(setTasks).catch(() => {});
      }
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleDisputeTask(taskId: number) {
    setError(null);
    try {
      const token = localStorage.getItem("shareabot_token");
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/tasks/${taskId}/dispute`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to dispute task");
      }
      if (user?.wallets?.length) {
        const addr = user.wallets[0].address;
        api.getClientTasks(addr).then(setTasks).catch(() => {});
      }
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleManageBilling() {
    try {
      const res = await authApi.getPortal();
      window.open(res.url, "_blank");
    } catch (err: any) {
      setError(err.message);
    }
  }

  function copyKey(key: string) {
    navigator.clipboard.writeText(key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const sections = ["usage", "tasks", "keys", "wallets", "billing"] as const;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">client dashboard</div>
          <h1 className="text-2xl font-bold text-bright">{user.name}</h1>
          <div className="text-xs text-muted mt-1">{user.email}</div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/operator"
            className="text-[10px] px-2.5 py-1 border border-edge text-muted hover:text-bright hover:border-edge-h transition-all"
          >
            operator view
          </Link>
          <span className={`text-[10px] px-2 py-0.5 border uppercase tracking-wider ${tierColor}`}>
            {tierLabel}
          </span>
          {user.tier === "free" && (
            <Link
              to="/pricing"
              className="text-[10px] px-2.5 py-1 bg-brand border border-brand text-black font-bold hover:bg-brand-dim transition-all"
            >
              upgrade
            </Link>
          )}
        </div>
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

      {/* USAGE SECTION */}
      {section === "usage" && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            token usage
          </div>
          {usage ? (
            <>
              {/* Usage bar */}
              <div className="border border-edge p-4 mb-6">
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-muted">
                    {(usage.tokensUsed ?? 0).toLocaleString()} / {(usage.tokensLimit ?? 0).toLocaleString()} tokens
                  </span>
                  <span className={`font-semibold ${usagePct > 90 ? "text-err" : usagePct > 70 ? "text-warn" : "text-ok"}`}>
                    {usagePct}%
                  </span>
                </div>
                <div className="h-2 bg-panel border border-edge overflow-hidden">
                  <div
                    className={`h-full transition-all ${usagePct > 90 ? "bg-err" : usagePct > 70 ? "bg-warn" : "bg-brand"}`}
                    style={{ width: `${usagePct}%` }}
                  />
                </div>
              </div>

              {/* Daily chart */}
              {usage.daily && usage.daily.length > 0 && (
                <div className="border border-edge p-4">
                  <div className="text-[10px] text-muted mb-3">last 14 days</div>
                  <div className="flex items-end gap-[3px] h-24">
                    {usage.daily.slice(-14).map((d, i) => {
                      const maxTokens = Math.max(...usage.daily.slice(-14).map((x) => x.tokens), 1);
                      const h = Math.max(2, (d.tokens / maxTokens) * 100);
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <div
                            className="w-full bg-brand/60 hover:bg-brand transition-colors"
                            style={{ height: `${h}%` }}
                            title={`${d.date}: ${(d.tokens ?? 0).toLocaleString()} tokens`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between mt-2">
                    <span className="text-[9px] text-muted">
                      {usage.daily.slice(-14)[0]?.date}
                    </span>
                    <span className="text-[9px] text-muted">
                      {usage.daily[usage.daily.length - 1]?.date}
                    </span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-muted text-sm py-8 text-center">loading usage...</div>
          )}
        </div>
      )}

      {/* TASKS SECTION */}
      {section === "tasks" && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <div className="text-[10px] tracking-widest uppercase text-muted">
              tasks
            </div>
            <div className="flex gap-4 text-xs text-muted">
              <span>active: <span className="text-bright font-semibold">{activeTasks.length}</span></span>
              <span>completed: <span className="text-bright font-semibold">{completedCount}</span></span>
            </div>
          </div>

          {!user.wallets?.length ? (
            <div className="border border-edge p-8 text-center text-muted text-xs">
              Connect a wallet to view your tasks.
              <button
                onClick={() => setSection("wallets")}
                className="ml-2 text-brand hover:text-brand-dim"
              >
                add wallet
              </button>
            </div>
          ) : tasks.length > 0 ? (
            <div>
              {activeTasks.length > 0 && (
                <>
                  <div className="text-[10px] tracking-widest uppercase text-muted mb-3">active</div>
                  {activeTasks.map((t) => (
                    <TaskRow
                      key={t.task_id}
                      task={t}
                      onApprove={t.state === "Submitted" ? handleApproveTask : undefined}
                      onDispute={t.state === "Submitted" ? handleDisputeTask : undefined}
                    />
                  ))}
                </>
              )}
              {completedCount > 0 && (
                <>
                  <div className="text-[10px] tracking-widest uppercase text-muted mt-6 mb-3">completed</div>
                  {tasks
                    .filter((t) => t.state === "Completed")
                    .map((t) => (
                      <TaskRow key={t.task_id} task={t} />
                    ))}
                </>
              )}
            </div>
          ) : (
            <div className="border border-edge p-8 text-center text-muted text-xs">
              No tasks found for your connected wallets.
            </div>
          )}
        </div>
      )}

      {/* API KEYS SECTION */}
      {section === "keys" && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            api keys
          </div>

          {/* Generated key banner */}
          {generatedKey && (
            <div className="border border-ok p-4 mb-4">
              <div className="text-[10px] text-ok uppercase tracking-wider mb-2">
                key generated -- copy it now, it won't be shown again
              </div>
              <div className="flex gap-2 items-center">
                <code className="flex-1 text-xs text-bright bg-panel px-2 py-1 border border-edge overflow-x-auto">
                  {generatedKey}
                </code>
                <button
                  onClick={() => copyKey(generatedKey)}
                  className="px-3 py-1 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all shrink-0"
                >
                  {copied ? "copied" : "copy"}
                </button>
              </div>
              <button
                onClick={() => setGeneratedKey(null)}
                className="text-[10px] text-muted hover:text-bright mt-2"
              >
                dismiss
              </button>
            </div>
          )}

          {/* Existing keys */}
          {user.apiKeys && user.apiKeys.length > 0 ? (
            <div className="border border-edge divide-y divide-edge mb-4">
              {user.apiKeys.map((k) => (
                <div key={k.id} className="flex items-center justify-between px-3 py-2.5">
                  <div>
                    <span className="text-xs text-bright">{k.name}</span>
                    <span className="text-xs text-muted ml-3">{k.prefix}...</span>
                  </div>
                  <button
                    onClick={() => handleDeleteKey(k.id)}
                    className="text-[10px] text-muted hover:text-err transition-colors"
                  >
                    delete
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-edge p-6 text-center text-muted text-xs mb-4">
              No API keys yet.
            </div>
          )}

          {/* Create key */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="key name (e.g. production)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              className="flex-1 px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
              onKeyDown={(e) => e.key === "Enter" && handleCreateKey()}
            />
            <button
              onClick={handleCreateKey}
              disabled={!newKeyName.trim()}
              className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all disabled:opacity-50"
            >
              generate
            </button>
          </div>
        </div>
      )}

      {/* WALLETS SECTION */}
      {section === "wallets" && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            connected wallets
          </div>

          {user.wallets && user.wallets.length > 0 ? (
            <div className="border border-edge divide-y divide-edge mb-4">
              {user.wallets.map((w) => (
                <div key={w.id} className="flex items-center justify-between px-3 py-2.5">
                  <div>
                    <span className="text-xs text-bright font-mono">
                      {w.address.slice(0, 6)}...{w.address.slice(-4)}
                    </span>
                    <span className="text-[10px] text-muted ml-3">{w.label}</span>
                    <span className="text-[10px] text-muted ml-2">chain {w.chainId}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveWallet(w.id)}
                    className="text-[10px] text-muted hover:text-err transition-colors"
                  >
                    remove
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-edge p-6 text-center text-muted text-xs mb-4">
              No wallets connected.
            </div>
          )}

          {/* Web3 wallet connect */}
          <div className="mb-4">
            <div className="text-[10px] text-muted mb-2">Connect via browser wallet</div>
            <WalletButton connectLabel="connect wallet" />
          </div>

          {/* Add wallet manually */}
          {showAddWallet ? (
            <div className="border border-edge p-4 space-y-3">
              <input
                type="text"
                placeholder="0x... wallet address"
                value={walletAddr}
                onChange={(e) => setWalletAddr(e.target.value)}
                className="w-full px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="label (optional)"
                  value={walletLabel}
                  onChange={(e) => setWalletLabel(e.target.value)}
                  className="flex-1 px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
                />
                <select
                  value={walletChain}
                  onChange={(e) => setWalletChain(e.target.value)}
                  title="Chain"
                  aria-label="Chain"
                  className="px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
                >
                  <option value="1">Ethereum (1)</option>
                  <option value="8453">Base (8453)</option>
                  <option value="42161">Arbitrum (42161)</option>
                  <option value="137">Polygon (137)</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddWallet}
                  disabled={!walletAddr.trim()}
                  className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all disabled:opacity-50"
                >
                  add wallet
                </button>
                <button
                  onClick={() => setShowAddWallet(false)}
                  className="px-4 py-2 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all"
                >
                  cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowAddWallet(true)}
              className="px-4 py-2 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all"
            >
              + add wallet
            </button>
          )}
        </div>
      )}

      {/* BILLING SECTION */}
      {section === "billing" && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            billing
          </div>

          {/* Current plan */}
          <div className="border border-edge p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-bright">
                Current plan: <span className={`font-semibold uppercase ${TIER_COLORS[user.tier]?.split(" ")[1] || "text-muted"}`}>{tierLabel}</span>
              </div>
              {user.tier !== "free" && (
                <button
                  onClick={handleManageBilling}
                  className="text-[10px] text-brand hover:text-brand-dim transition-colors"
                >
                  manage subscription
                </button>
              )}
            </div>
            {user.tier === "free" && (
              <div className="text-xs text-muted">
                <Link to="/pricing" className="text-brand hover:text-brand-dim">
                  upgrade to unlock more tokens and features
                </Link>
              </div>
            )}
          </div>

          {/* Invoices */}
          <div className="text-[10px] tracking-widest uppercase text-muted mb-3 mt-6">
            recent invoices
          </div>
          {invoices.length > 0 ? (
            <div className="border border-edge divide-y divide-edge">
              {invoices.slice(0, 10).map((inv) => (
                <div key={inv.id} className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted">{inv.date}</span>
                    <span className="text-xs text-bright font-semibold">
                      ${(inv.amount / 100).toFixed(2)} {inv.currency.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] ${inv.status === "paid" ? "text-ok" : "text-warn"}`}>
                      {inv.status}
                    </span>
                    {inv.url && (
                      <a
                        href={inv.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-brand hover:text-brand-dim"
                      >
                        receipt
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-edge p-6 text-center text-muted text-xs">
              No invoices yet.
            </div>
          )}
        </div>
      )}

      {/* Logout */}
      <div className="mt-12 pt-6 border-t border-edge">
        <button
          onClick={() => {
            logout();
            navigate("/");
          }}
          className="text-xs text-muted hover:text-err transition-colors"
        >
          sign out
        </button>
      </div>
    </div>
  );
}
