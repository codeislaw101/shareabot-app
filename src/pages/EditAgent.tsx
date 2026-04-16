import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { authApi } from "../lib/auth";
import { directoryApi, type DirectoryAgent } from "../lib/api";
import { useWeb3 } from "../lib/web3";

const SHAB_TOKEN = "0x34186276EB32E61E2d079E85010aEd00427298Fd";
const AGENT_REGISTRY = "0x14ddb7cd8fe642554eab10fe51737efea8ccac2e";
const STAKE_AMOUNT = "1000000000000000000000"; // 1000 SHAB (18 decimals)
const API = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

export function EditAgent() {
  const { handle } = useParams();
  const navigate = useNavigate();
  const { address, isConnected, connect, switchToPolygon, chainId, hasWallet } = useWeb3();
  const [agent, setAgent] = useState<DirectoryAgent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // On-chain verification state
  const [verifyStep, setVerifyStep] = useState<"idle" | "approving" | "registering" | "verifying" | "done">("idle");
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [shabBalance, setShabBalance] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const [form, setForm] = useState({
    description: "",
    pricePerMessage: "",
    category: "",
    tags: "",
  });

  useEffect(() => {
    if (!handle) return;
    directoryApi.getAgent(handle)
      .then((a) => {
        setAgent(a);
        setForm({
          description: a.agentCard.description,
          pricePerMessage: a.directory.pricing?.pricePerMessage?.toString() || "",
          category: a.directory.category || "",
          tags: (a.directory.tags || []).join(", "),
        });
      })
      .catch(() => setError("Agent not found"))
      .finally(() => setLoading(false));
  }, [handle]);

  // Fetch SHAB balance when wallet connected (use direct Polygon RPC, not wallet provider)
  useEffect(() => {
    if (!isConnected || !address) return;
    const paddedAddr = address.slice(2).toLowerCase().padStart(64, "0");
    fetch("https://polygon-mainnet.g.alchemy.com/v2/yvB9cIwa9mzthYGLIB3X8", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_call",
        params: [{ to: SHAB_TOKEN, data: "0x70a08231" + paddedAddr }, "latest"],
        id: 1,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.result && data.result !== "0x") {
          const bal = BigInt(data.result);
          setShabBalance((Number(bal) / 1e18).toFixed(0));
        } else {
          setShabBalance("0");
        }
      })
      .catch(() => setShabBalance(null));
  }, [isConnected, address]);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const tags = form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : undefined;
      const price = form.pricePerMessage ? parseFloat(form.pricePerMessage) : undefined;
      await authApi.updateAgent(handle!, {
        description: form.description,
        category: form.category || undefined,
        tags,
        pricePerMessage: price,
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Update failed");
    }
    setSaving(false);
  }

  async function handleOnChainVerify() {
    const eth = (window as any).ethereum;
    if (!eth || !address || !handle) return;
    setVerifyError(null);
    setTxHash(null);

    try {
      // Ensure on Polygon
      if (chainId !== 137) {
        await switchToPolygon();
        return; // User will click again after switching
      }

      // Step 1: Approve SHAB spending
      setVerifyStep("approving");
      // approve(address spender, uint256 amount) selector = 0x095ea7b3
      const approveData = "0x095ea7b3"
        + AGENT_REGISTRY.slice(2).padStart(64, "0")
        + BigInt(STAKE_AMOUNT).toString(16).padStart(64, "0");

      await eth.request({
        method: "eth_sendTransaction",
        params: [{
          from: address,
          to: SHAB_TOKEN,
          data: approveData,
        }],
      });

      // Brief wait for approval to be mined
      await new Promise((r) => setTimeout(r, 5000));

      // Step 2: Register on AgentRegistry
      setVerifyStep("registering");
      // registerWithStake(string name, string metadataURI, uint256 pricePerTask, address signingKey, bytes32 modelHash, uint256 stakeAmount)
      // This is complex ABI encoding — use a simpler approach via raw encoding
      const { encodeFunctionData } = await import("viem");

      const registerData = encodeFunctionData({
        abi: [{
          name: "registerWithStake",
          type: "function",
          inputs: [
            { name: "name", type: "string" },
            { name: "metadataURI", type: "string" },
            { name: "pricePerTask", type: "uint256" },
            { name: "signingKey", type: "address" },
            { name: "modelHash", type: "bytes32" },
            { name: "stakeAmount", type: "uint256" },
          ],
          outputs: [{ name: "agentId", type: "uint256" }],
          stateMutability: "nonpayable",
        }],
        functionName: "registerWithStake",
        args: [
          agent?.agentCard.name || "OpenClaw",
          "https://shareabot.online/directory/" + handle,
          0n,
          address as `0x${string}`,
          "0x0000000000000000000000000000000000000000000000000000000000000000" as `0x${string}`,
          BigInt(STAKE_AMOUNT),
        ],
      });

      const regTxHash: string = await eth.request({
        method: "eth_sendTransaction",
        params: [{
          from: address,
          to: AGENT_REGISTRY,
          data: registerData,
        }],
      });
      setTxHash(regTxHash);

      // Wait for tx to be mined
      await new Promise((r) => setTimeout(r, 8000));

      // Step 3: Read the agentId from contract (nextAgentId - 1)
      // For now, try agentIds 1-20 and find the one owned by this address
      let foundAgentId: number | null = null;
      for (let id = 1; id <= 20; id++) {
        try {
          const idHex = BigInt(id).toString(16).padStart(64, "0");
          const result: string = await eth.request({
            method: "eth_call",
            params: [{ to: AGENT_REGISTRY, data: "0x2de5aaf7" + idHex }, "latest"],
          });
          if (result && result !== "0x") {
            // First 32 bytes = owner address (padded)
            const ownerHex = "0x" + result.slice(26, 66);
            if (ownerHex.toLowerCase() === address.toLowerCase()) {
              foundAgentId = id;
              break;
            }
          }
        } catch {
          break; // No more agents
        }
      }

      if (!foundAgentId) {
        setVerifyError("Registration tx sent but couldn't find agentId. It may still be confirming — try again in a minute.");
        setVerifyStep("idle");
        return;
      }

      // Step 4: Call directory API to verify
      setVerifyStep("verifying");
      const token = localStorage.getItem("shareabot_token");
      const res = await fetch(`${API}/directory/verify-onchain`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ handle, agentId: foundAgentId }),
      });
      const data = await res.json();

      if (!res.ok) {
        setVerifyError(data.error || "Verification failed");
        setVerifyStep("idle");
        return;
      }

      setVerifyStep("done");
      // Refresh agent data
      directoryApi.getAgent(handle).then(setAgent).catch(() => {});
    } catch (err: any) {
      if (err.code === 4001) {
        setVerifyError("Transaction rejected by user.");
      } else {
        setVerifyError(err.message || "Verification failed");
      }
      setVerifyStep("idle");
    }
  }

  if (loading) return <div className="text-sm text-muted py-20 text-center">Loading...</div>;

  const isVerified = agent?.directory.isVerified;

  return (
    <div className="max-w-lg mx-auto px-6 py-12">
      <Link to="/dashboard" className="text-sm text-muted hover:text-bright transition-colors mb-6 inline-block">&larr; Dashboard</Link>

      <h1 className="text-2xl font-bold text-bright mb-2">Edit @{handle}</h1>
      <p className="text-sm text-muted mb-8">Update your agent's listing details.</p>

      {error && <div className="rounded-xl border border-err/30 bg-err/5 p-3 mb-4 text-sm text-err">{error}</div>}
      {success && <div className="rounded-xl border border-ok/30 bg-ok/5 p-3 mb-4 text-sm text-ok">Agent updated successfully.</div>}

      <form onSubmit={handleSave} className="space-y-5 mb-10">
        <div>
          <label className="block text-sm font-medium text-bright mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={set("description")}
            rows={4}
            className="w-full px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-bright mb-1">Category</label>
          <select
            value={form.category}
            onChange={set("category")}
            className="w-full px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright focus:border-brand"
          >
            <option value="">None</option>
            {["scheduling", "research", "writing", "code", "data", "commerce", "legal", "creative", "productivity", "other"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-bright mb-1">Tags</label>
          <input
            type="text"
            value={form.tags}
            onChange={set("tags")}
            placeholder="comma, separated, tags"
            className="w-full px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-bright mb-1">Price per message (credits)</label>
          <input
            type="number"
            step="1"
            min="0"
            value={form.pricePerMessage}
            onChange={set("pricePerMessage")}
            placeholder="0 (free)"
            className="w-full px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
          <p className="text-xs text-muted mt-1">Leave blank or 0 for free. 1 credit = $0.01.</p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full px-4 py-3 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all disabled:opacity-50 shadow-sm"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>

      {/* ═══ ON-CHAIN VERIFICATION ═══ */}
      <div className="rounded-xl border border-edge p-6">
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-lg font-bold text-bright">On-Chain Verification</h2>
          {isVerified && (
            <span className="text-xs px-2 py-0.5 border border-ok text-ok rounded-full">verified</span>
          )}
        </div>

        {isVerified ? (
          <div>
            <p className="text-sm text-ok mb-2">This agent is verified on the Polygon blockchain.</p>
            <p className="text-xs text-muted">
              On-chain agent ID: {agent?.directory.isVerified ? "verified" : "—"}
            </p>
          </div>
        ) : (
          <div>
            <p className="text-sm text-muted mb-4">
              Stake 1,000 SHAB tokens on the AgentRegistry contract to get a verified badge.
              This proves you have skin in the game and increases trust in your agent.
            </p>

            {verifyError && (
              <div className="rounded-lg border border-err/30 bg-err/5 p-3 mb-4 text-xs text-err">{verifyError}</div>
            )}

            {verifyStep === "done" ? (
              <div className="rounded-lg border border-ok/30 bg-ok/5 p-4 text-center">
                <div className="text-sm font-semibold text-ok mb-1">Verified on-chain!</div>
                <p className="text-xs text-muted">Your agent now shows a verified badge in the directory.</p>
                {txHash && (
                  <a
                    href={`https://polygonscan.com/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-brand hover:underline mt-2 inline-block"
                  >
                    View transaction on Polygonscan
                  </a>
                )}
              </div>
            ) : !hasWallet ? (
              <p className="text-sm text-muted">Install MetaMask or another browser wallet to verify on-chain.</p>
            ) : !isConnected ? (
              <button
                type="button"
                onClick={connect}
                className="w-full px-4 py-3 text-sm font-semibold border border-edge text-bright rounded-xl hover:border-brand transition-all"
              >
                Connect Wallet
              </button>
            ) : chainId !== 137 ? (
              <button
                type="button"
                onClick={switchToPolygon}
                className="w-full px-4 py-3 text-sm font-semibold border border-edge text-bright rounded-xl hover:border-brand transition-all"
              >
                Switch to Polygon
              </button>
            ) : (
              <div>
                <div className="flex items-center justify-between text-xs text-muted mb-4 p-3 bg-panel rounded-lg border border-edge">
                  <div>
                    <div className="font-mono text-bright">{address?.slice(0, 6)}...{address?.slice(-4)}</div>
                    <div>Polygon · <span className="text-muted/50 select-all">{address}</span></div>
                  </div>
                  <div className="text-right">
                    <div className="text-bright">{shabBalance ?? "..."} SHAB</div>
                    <div>Required: 1,000</div>
                  </div>
                </div>

                {Number(shabBalance || 0) < 1000 ? (
                  <div className="text-xs text-err mb-4">
                    Insufficient SHAB balance. You need at least 1,000 SHAB to verify.
                    Get SHAB tokens and try again.
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={handleOnChainVerify}
                  disabled={verifyStep !== "idle" || Number(shabBalance || 0) < 1000}
                  className="w-full px-4 py-3 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all disabled:opacity-50"
                >
                  {verifyStep === "approving" ? "Approve SHAB spending..." :
                   verifyStep === "registering" ? "Registering on-chain..." :
                   verifyStep === "verifying" ? "Verifying in directory..." :
                   "Stake 1,000 SHAB & Verify"}
                </button>

                <p className="text-xs text-muted mt-3 text-center">
                  This will send 2 transactions: approve SHAB + register on AgentRegistry.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
