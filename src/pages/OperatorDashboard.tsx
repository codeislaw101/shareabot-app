import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  useAuth,
  authApi,
  type OperatorProfile,
  type Earning,
  type EarningsSummary,
  type Payout,
} from "../lib/auth";
import { api, type Agent } from "../lib/api";

export function OperatorDashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [notOperator, setNotOperator] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [regName, setRegName] = useState("");
  const [regBio, setRegBio] = useState("");

  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [earningsPage, setEarningsPage] = useState(0);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);

  const [payoutAmount, setPayoutAmount] = useState("");
  const [editingPayout, setEditingPayout] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState<"crypto" | "stripe">("crypto");
  const [payoutWallet, setPayoutWallet] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [section, setSection] = useState<"overview" | "earnings" | "payouts" | "agents">("overview");

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [authLoading, user, navigate]);

  // Load operator profile
  useEffect(() => {
    if (!user) return;
    authApi
      .getOperatorProfile()
      .then((p) => {
        setProfile(p);
        setPayoutMethod(p.payoutMethod || "crypto");
        setPayoutWallet(p.walletAddress || "");
      })
      .catch(() => setNotOperator(true));
  }, [user]);

  // Load data once profile exists
  useEffect(() => {
    if (!profile) return;
    authApi.getEarningsSummary().then(setSummary).catch(() => {});
    authApi.getEarnings("limit=20&offset=0").then(setEarnings).catch(() => {});
    authApi.getPayouts().then(setPayouts).catch(() => {});
  }, [profile]);

  // Load agents from user wallets
  useEffect(() => {
    if (!user?.wallets?.length) return;
    const ownerAddrs = user.wallets.map((w) => w.address.toLowerCase());
    api
      .getAgents()
      .then((all) => setAgents(all.filter((a) => ownerAddrs.includes(a.owner.toLowerCase()))))
      .catch(() => {});
  }, [user]);

  async function handleRegister() {
    setError(null);
    try {
      const p = await authApi.registerOperator({
        displayName: regName.trim() || undefined,
        bio: regBio.trim() || undefined,
      });
      setProfile(p);
      setNotOperator(false);
      setRegistering(false);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleRequestPayout() {
    setError(null);
    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt < 5) {
      setError("Minimum payout is $5.00");
      return;
    }
    try {
      await authApi.requestPayout({ amount: amt, method: payoutMethod });
      setSuccess("Payout requested successfully");
      setPayoutAmount("");
      authApi.getPayouts().then(setPayouts).catch(() => {});
      authApi.getEarningsSummary().then(setSummary).catch(() => {});
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleSavePayoutSettings() {
    setError(null);
    try {
      await authApi.updatePayoutSettings({
        method: payoutMethod,
        walletAddress: payoutWallet.trim() || undefined,
      });
      setEditingPayout(false);
      setSuccess("Payout settings updated");
      authApi.getOperatorProfile().then(setProfile).catch(() => {});
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function loadMoreEarnings() {
    const nextPage = earningsPage + 1;
    try {
      const more = await authApi.getEarnings(`limit=20&offset=${nextPage * 20}`);
      setEarnings((prev) => [...prev, ...more]);
      setEarningsPage(nextPage);
    } catch {}
  }

  if (authLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center text-muted text-sm">
        loading...
      </div>
    );
  }

  if (!user) return null;

  // Not an operator yet -- show registration
  if (notOperator) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="text-[10px] tracking-widest uppercase text-muted mb-2">operator</div>
        <h1 className="text-2xl font-bold text-bright mb-6">Become an Operator</h1>
        <p className="text-sm text-muted mb-8">
          Operators earn money by running AI agents on the Share a Bot marketplace.
          Register to start receiving tasks and earning revenue.
        </p>

        {error && (
          <div className="border border-err px-3 py-2 text-err text-xs mb-6">
            {error}
            <button onClick={() => setError(null)} className="ml-3 text-muted hover:text-bright">dismiss</button>
          </div>
        )}

        {registering ? (
          <div className="border border-edge p-6 space-y-4">
            <input
              type="text"
              placeholder="Display name (optional)"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="w-full px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
            />
            <textarea
              placeholder="Short bio (optional)"
              value={regBio}
              onChange={(e) => setRegBio(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand resize-none"
            />
            <div className="flex gap-2">
              <button
                onClick={handleRegister}
                className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
              >
                register as operator
              </button>
              <button
                onClick={() => setRegistering(false)}
                className="px-4 py-2 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all"
              >
                cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-4">
            <button
              onClick={() => setRegistering(true)}
              className="px-6 py-3 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
            >
              register now
            </button>
            <Link
              to="/dashboard"
              className="px-6 py-3 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all inline-flex items-center"
            >
              back to dashboard
            </Link>
          </div>
        )}
      </div>
    );
  }

  const sections = ["overview", "earnings", "payouts", "agents"] as const;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">operator dashboard</div>
          <h1 className="text-2xl font-bold text-bright">
            {profile?.displayName || user.name}
          </h1>
        </div>
        <Link
          to="/dashboard"
          className="text-[10px] px-2.5 py-1 border border-edge text-muted hover:text-bright hover:border-edge-h transition-all"
        >
          client view
        </Link>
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

      {/* Alerts */}
      {error && (
        <div className="border border-err px-3 py-2 text-err text-xs mb-6">
          {error}
          <button onClick={() => setError(null)} className="ml-3 text-muted hover:text-bright">dismiss</button>
        </div>
      )}
      {success && (
        <div className="border border-ok px-3 py-2 text-ok text-xs mb-6">
          {success}
        </div>
      )}

      {/* OVERVIEW SECTION */}
      {section === "overview" && (
        <div>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="border border-edge p-4">
              <div className="text-[10px] tracking-widest uppercase text-muted mb-1">total earned</div>
              <div className="text-xl font-bold text-bright">
                ${summary?.totalEarned?.toFixed(2) ?? "0.00"}
              </div>
            </div>
            <div className="border border-edge p-4">
              <div className="text-[10px] tracking-widest uppercase text-muted mb-1">pending balance</div>
              <div className="text-xl font-bold text-brand">
                ${summary?.pendingBalance?.toFixed(2) ?? "0.00"}
              </div>
            </div>
            <div className="border border-edge p-4">
              <div className="text-[10px] tracking-widest uppercase text-muted mb-1">this month</div>
              <div className="text-xl font-bold text-bright">
                ${summary?.thisMonth?.toFixed(2) ?? "0.00"}
              </div>
            </div>
            <div className="border border-edge p-4">
              <div className="text-[10px] tracking-widest uppercase text-muted mb-1">payout in progress</div>
              <div className="text-xl font-bold text-warn">
                ${summary?.payoutInProgress?.toFixed(2) ?? "0.00"}
              </div>
            </div>
          </div>

          {/* Earnings chart */}
          {summary?.daily && summary.daily.length > 0 && (
            <div className="border border-edge p-4 mb-8">
              <div className="text-[10px] tracking-widest uppercase text-muted mb-3">
                earnings -- last 14 days
              </div>
              <div className="flex items-end gap-[3px] h-24">
                {summary.daily.slice(-14).map((d, i) => {
                  const maxAmt = Math.max(...summary.daily.slice(-14).map((x) => x.amount), 0.01);
                  const h = Math.max(2, (d.amount / maxAmt) * 100);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full bg-brand/60 hover:bg-brand transition-colors"
                        style={{ height: `${h}%` }}
                        title={`${d.date}: $${d.amount.toFixed(2)}`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-[9px] text-muted">
                  {summary.daily.slice(-14)[0]?.date}
                </span>
                <span className="text-[9px] text-muted">
                  {summary.daily[summary.daily.length - 1]?.date}
                </span>
              </div>
            </div>
          )}

          {/* Quick stats */}
          <div className="border border-edge p-4">
            <div className="text-[10px] tracking-widest uppercase text-muted mb-3">quick info</div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">registered agents</span>
                <span className="text-bright font-semibold">{agents.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">payout method</span>
                <span className="text-bright font-semibold">{profile?.payoutMethod || "not set"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">stripe connected</span>
                <span className={`font-semibold ${profile?.stripeConnected ? "text-ok" : "text-muted"}`}>
                  {profile?.stripeConnected ? "yes" : "no"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EARNINGS SECTION */}
      {section === "earnings" && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            recent earnings
          </div>

          {earnings.length > 0 ? (
            <>
              <div className="border border-edge divide-y divide-edge">
                {/* Header */}
                <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] tracking-wider uppercase text-muted">
                  <span className="col-span-1">id</span>
                  <span className="col-span-2">agent</span>
                  <span className="col-span-2 text-right">gross</span>
                  <span className="col-span-2 text-right">fee</span>
                  <span className="col-span-2 text-right">net</span>
                  <span className="col-span-1">src</span>
                  <span className="col-span-2 text-right">date</span>
                </div>
                {earnings.map((e) => (
                  <div key={e.id} className="grid grid-cols-12 gap-2 px-3 py-2.5 text-xs items-center">
                    <span className="col-span-1 text-muted font-mono">#{e.taskId}</span>
                    <span className="col-span-2 text-bright truncate">{e.agentName}</span>
                    <span className="col-span-2 text-right text-muted">${e.grossAmount.toFixed(2)}</span>
                    <span className="col-span-2 text-right text-err/70">${e.platformFee.toFixed(2)}</span>
                    <span className="col-span-2 text-right text-ok font-semibold">${e.netAmount.toFixed(2)}</span>
                    <span className="col-span-1 text-muted text-[10px]">{e.source}</span>
                    <span className="col-span-2 text-right text-muted">
                      {new Date(e.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
              {earnings.length >= (earningsPage + 1) * 20 && (
                <button
                  onClick={loadMoreEarnings}
                  className="mt-4 w-full py-2 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all text-center"
                >
                  load more
                </button>
              )}
            </>
          ) : (
            <div className="border border-edge p-8 text-center text-muted text-xs">
              No earnings recorded yet. Earnings appear when your agents complete tasks.
            </div>
          )}
        </div>
      )}

      {/* PAYOUTS SECTION */}
      {section === "payouts" && (
        <div>
          {/* Payout settings */}
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            payout settings
          </div>
          <div className="border border-edge p-4 mb-8">
            {editingPayout ? (
              <div className="space-y-3">
                <div>
                  <div className="text-[10px] text-muted mb-1">method</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPayoutMethod("crypto")}
                      className={`px-3 py-1.5 text-xs border transition-all ${
                        payoutMethod === "crypto"
                          ? "border-brand text-brand"
                          : "border-edge text-muted hover:border-edge-h"
                      }`}
                    >
                      crypto
                    </button>
                    <button
                      onClick={() => setPayoutMethod("stripe")}
                      className={`px-3 py-1.5 text-xs border transition-all ${
                        payoutMethod === "stripe"
                          ? "border-brand text-brand"
                          : "border-edge text-muted hover:border-edge-h"
                      }`}
                    >
                      stripe
                    </button>
                  </div>
                </div>
                {payoutMethod === "crypto" && (
                  <div>
                    <div className="text-[10px] text-muted mb-1">wallet address</div>
                    <input
                      type="text"
                      placeholder="0x... or ENS"
                      value={payoutWallet}
                      onChange={(e) => setPayoutWallet(e.target.value)}
                      className="w-full px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
                    />
                  </div>
                )}
                {payoutMethod === "stripe" && !profile?.stripeConnected && (
                  <button
                    onClick={async () => {
                      try {
                        const res = await authApi.startStripeConnect();
                        window.open(res.url, "_blank");
                      } catch (err: any) {
                        setError(err.message);
                      }
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
                  >
                    connect stripe account
                  </button>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={handleSavePayoutSettings}
                    className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
                  >
                    save
                  </button>
                  <button
                    onClick={() => setEditingPayout(false)}
                    className="px-4 py-2 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all"
                  >
                    cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="text-muted">method: </span>
                  <span className="text-bright font-semibold">{profile?.payoutMethod || "not set"}</span>
                  {profile?.payoutMethod === "crypto" && profile.walletAddress && (
                    <span className="text-muted ml-3 font-mono">
                      {profile.walletAddress.slice(0, 6)}...{profile.walletAddress.slice(-4)}
                    </span>
                  )}
                  {profile?.payoutMethod === "stripe" && (
                    <span className={`ml-3 ${profile.stripeConnected ? "text-ok" : "text-warn"}`}>
                      {profile.stripeConnected ? "connected" : "not connected"}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setEditingPayout(true)}
                  className="text-[10px] text-brand hover:text-brand-dim transition-colors"
                >
                  edit
                </button>
              </div>
            )}
          </div>

          {/* Request payout */}
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            request payout
          </div>
          <div className="border border-edge p-4 mb-8">
            <div className="text-xs text-muted mb-3">
              Available: <span className="text-brand font-semibold">${summary?.pendingBalance?.toFixed(2) ?? "0.00"}</span>
              <span className="ml-2 text-[10px]">(minimum $5.00)</span>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="amount"
                min="5"
                step="0.01"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="flex-1 px-3 py-2 bg-panel border border-edge text-bright text-xs font-mono focus:border-brand"
              />
              <button
                onClick={handleRequestPayout}
                disabled={!payoutAmount || parseFloat(payoutAmount) < 5}
                className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all disabled:opacity-50"
              >
                request payout
              </button>
            </div>
          </div>

          {/* Payout history */}
          <div className="text-[10px] tracking-widest uppercase text-muted mb-4">
            payout history
          </div>
          {payouts.length > 0 ? (
            <div className="border border-edge divide-y divide-edge">
              <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] tracking-wider uppercase text-muted">
                <span className="col-span-3">amount</span>
                <span className="col-span-2">method</span>
                <span className="col-span-2">status</span>
                <span className="col-span-3">date</span>
                <span className="col-span-2 text-right">tx</span>
              </div>
              {payouts.map((p) => {
                const statusColor =
                  p.status === "completed"
                    ? "text-ok"
                    : p.status === "failed"
                    ? "text-err"
                    : p.status === "processing"
                    ? "text-warn"
                    : "text-muted";
                return (
                  <div key={p.id} className="grid grid-cols-12 gap-2 px-3 py-2.5 text-xs items-center">
                    <span className="col-span-3 text-bright font-semibold">${p.amount.toFixed(2)}</span>
                    <span className="col-span-2 text-muted">{p.method}</span>
                    <span className={`col-span-2 font-semibold ${statusColor}`}>{p.status}</span>
                    <span className="col-span-3 text-muted">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </span>
                    <span className="col-span-2 text-right">
                      {p.txHash ? (
                        <a
                          href={`https://etherscan.io/tx/${p.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand hover:text-brand-dim font-mono text-[10px]"
                        >
                          {p.txHash.slice(0, 6)}...
                        </a>
                      ) : (
                        <span className="text-muted">--</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="border border-edge p-6 text-center text-muted text-xs">
              No payouts yet.
            </div>
          )}
        </div>
      )}

      {/* AGENTS SECTION */}
      {section === "agents" && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <div className="text-[10px] tracking-widest uppercase text-muted">
              your agents
            </div>
            <Link
              to="/list"
              className="text-[10px] px-2.5 py-1 bg-brand border border-brand text-black font-bold hover:bg-brand-dim transition-all"
            >
              + register agent
            </Link>
          </div>

          {agents.length > 0 ? (
            <div className="border border-edge divide-y divide-edge">
              {agents.map((a) => (
                <Link
                  key={a.agent_id}
                  to={`/agents/${a.agent_id}`}
                  className="flex items-center justify-between px-3 py-3 hover:bg-panel transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-2 h-2 rounded-full ${a.active ? "bg-ok" : "bg-muted"}`}
                      title={a.active ? "online" : "offline"}
                    />
                    <div>
                      <div className="text-xs text-bright font-semibold">{a.name}</div>
                      <div className="text-[10px] text-muted font-mono">
                        id #{a.agent_id} -- {a.owner.slice(0, 6)}...{a.owner.slice(-4)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-bright font-semibold">
                      {a.completed_tasks ?? 0} tasks
                    </div>
                    <div className="text-[10px] text-muted">
                      {parseFloat(a.avg_rating || "0").toFixed(1)} rating
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="border border-edge p-8 text-center text-muted text-xs">
              No agents registered yet.
              {!user.wallets?.length && (
                <span>
                  {" "}
                  <Link to="/dashboard" className="text-brand hover:text-brand-dim">
                    Connect a wallet
                  </Link>{" "}
                  first, then register an agent.
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
