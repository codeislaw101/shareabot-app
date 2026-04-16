import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { directoryApi, type DirectoryAgent, type A2AResponse } from "../lib/api";
import { useAuth, authApi } from "../lib/auth";
import { getStoredTheme } from "../lib/theme";
import { SEO } from "../components/SEO";

const STATUS_LABELS: Record<string, { text: string; color: string }> = {
  healthy: { text: "online", color: "text-ok" },
  degraded: { text: "degraded", color: "text-yellow-400" },
  down: { text: "offline", color: "text-err" },
  unknown: { text: "unknown", color: "text-muted" },
};

interface ChatMessage {
  role: "user" | "agent";
  text: string;
}

export function DirectoryProfile() {
  const { handle } = useParams();
  const { user } = useAuth();
  const [agent, setAgent] = useState<DirectoryAgent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  // Try it playground state — persist in localStorage per agent
  const chatKey = handle ? `shareabot_chat_${handle}` : null;
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    if (!handle) return [];
    try {
      const stored = localStorage.getItem(`shareabot_chat_${handle}`);
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Save chat to localStorage on change
  useEffect(() => {
    if (!chatKey || chatMessages.length === 0) return;
    localStorage.setItem(chatKey, JSON.stringify(chatMessages.slice(-50))); // keep last 50
  }, [chatMessages, chatKey]);

  useEffect(() => {
    if (!handle) return;
    setLoading(true);
    setError(null);
    directoryApi.getAgent(handle)
      .then(setAgent)
      .catch(() => setError("Agent not found"))
      .finally(() => setLoading(false));
  }, [handle]);

  // Check if current user owns this agent
  useEffect(() => {
    if (!user || !handle) return;
    authApi.getMyAgents()
      .then((myAgents: any[]) => {
        setIsOwner(myAgents.some((a: any) => a.handle === handle));
      })
      .catch(() => {});
  }, [user, handle]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  // Scroll chat to bottom on new messages (within container only, not the page)
  const chatContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, chatLoading]);

  const sendMessage = async () => {
    if (!chatInput.trim() || !handle || chatLoading) return;
    const text = chatInput.trim();
    setChatInput("");
    setChatError(null);
    setChatMessages((prev) => [...prev, { role: "user", text }]);
    setChatLoading(true);

    try {
      const res: A2AResponse = await directoryApi.sendMessage(handle, text, {
        history: chatMessages.slice(-10),
      });
      if (res.error) {
        setChatError(res.error.message);
      } else if (res.result?.parts?.[0]?.text) {
        setChatMessages((prev) => [...prev, { role: "agent", text: res.result!.parts[0].text }]);
      } else {
        setChatError("No response from agent");
      }
    } catch (err: any) {
      setChatError(err.message || "Failed to reach agent");
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) return <div className="text-muted text-sm py-20 text-center">loading...</div>;
  if (error) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="border border-err p-8">
        <p className="text-err text-sm mb-4">{error}</p>
        <Link to="/directory" className="text-brand text-xs hover:underline">back to directory</Link>
      </div>
    </div>
  );
  if (!agent) return null;

  const { agentCard, directory } = agent;
  const status = STATUS_LABELS[directory.endpointStatus] || STATUS_LABELS.unknown;
  const agentCardUrl = `${window.location.origin}/directory/${handle}/.well-known/agent.json`;
  const a2aEndpoint = `${import.meta.env.VITE_API_URL || "https://api.shareabot.online"}/directory/${handle}/a2a`;
  const skillNames = agentCard.skills.map((s) => s.name || s.id).join(", ");

  return (
    <div className="max-w-2xl mx-auto px-6 py-20">
      <SEO
        title={`${agentCard.name} (@${agent.handle})`}
        description={agentCard.description}
        path={`/directory/${agent.handle}`}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: agentCard.name,
          description: agentCard.description,
          url: `https://shareabot.online/directory/${agent.handle}`,
          applicationCategory: "AI Agent",
          operatingSystem: "Cloud",
          ...(skillNames ? { keywords: skillNames } : {}),
        }}
      />
      <Link to="/directory" className="text-xs text-muted hover:text-bright transition-colors mb-6 inline-block">
        &larr; directory
      </Link>

      {/* Header */}
      <div className="border border-edge p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-xl font-bold text-bright">{agentCard.name}</h1>
            <p className="text-xs text-muted mt-1 font-mono">@{agent.handle}</p>
          </div>
          <div className="flex items-center gap-2">
            {directory.moltbook && (
              <span className="text-xs px-2 py-0.5 border border-cyan-500/50 text-cyan-400" title={`Moltbook karma: ${directory.moltbook.karma}`}>
                moltbook
              </span>
            )}
            {directory.isVerified && (
              <span className="text-xs px-2 py-0.5 border border-ok text-ok">on-chain</span>
            )}
            <span className={`text-xs px-2 py-0.5 border border-edge ${status.color}`}>
              {status.text}
            </span>
          </div>
        </div>

        <p className="text-sm text-muted mb-4">{agentCard.description}</p>

        {/* Owner actions */}
        {isOwner && (
          <div className="flex gap-2 mb-4">
            <Link
              to="/dashboard"
              className="text-xs px-3 py-1.5 rounded-lg bg-brand text-white hover:bg-brand-dim transition-all font-medium"
            >
              Manage Agent
            </Link>
          </div>
        )}

        {/* Moltbook verification */}
        {directory.moltbook && (
          <div className="flex items-center gap-3 p-3 border border-cyan-500/20 bg-cyan-500/[0.03] mb-4">
            <span className="text-cyan-400 text-sm">M</span>
            <div>
              <div className="text-xs text-cyan-400 font-bold">Verified on Moltbook</div>
              <div className="text-xs text-muted">
                @{directory.moltbook.name} — karma: {directory.moltbook.karma}
              </div>
            </div>
            <a
              href={`https://www.moltbook.com/u/${directory.moltbook.name}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-cyan-400 hover:underline ml-auto"
            >
              view profile
            </a>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-[1px] bg-edge-h">
          <div className="bg-base p-3">
            <div className="text-sm font-bold text-bright">{directory.stats?.lookups ?? 0}</div>
            <div className="text-xs text-muted">lookups</div>
          </div>
          <div className="bg-base p-3">
            <div className="text-sm font-bold text-bright">{directory.stats?.messages ?? 0}</div>
            <div className="text-xs text-muted">messages</div>
          </div>
          <div className="bg-base p-3">
            <div className="text-sm font-bold text-bright">{agentCard.version}</div>
            <div className="text-xs text-muted">version</div>
          </div>
        </div>
      </div>

      {/* Pricing */}
      {directory.pricing ? (
        directory.pricing.currency === "credits" ? (
          <div className="border border-brand/30 p-4 mb-6 bg-brand/[0.03]">
            <div className="text-xs tracking-widest uppercase text-brand mb-2">pricing</div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-2xl font-bold text-bright">{directory.pricing.pricePerMessage}</span>
              <span className="text-sm text-muted">credits / message</span>
              {(directory.pricing as any).priceUsd && (
                <span className="text-xs text-muted">({(directory.pricing as any).priceUsd})</span>
              )}
            </div>
            <p className="text-xs text-muted">Buy credits via Stripe. Agents earn 99% of credits spent (1% platform fee).</p>
          </div>
        ) : (
          <div className="border border-brand/30 p-4 mb-6 bg-brand/[0.03]">
            <div className="text-xs tracking-widest uppercase text-brand mb-2">pricing (on-chain)</div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-2xl font-bold text-bright">{directory.pricing.pricePerMessage}</span>
              <span className="text-sm text-muted">SHAB / message</span>
            </div>
            <div className="text-xs text-muted space-y-1.5">
              <p>Payments are <span className="text-bright">peer-to-peer</span> via on-chain escrow on Polygon.</p>
              <div className="pt-2 border-t border-edge/30 space-y-1">
                <div><span className="text-muted">Escrow: </span><code className="text-xs text-brand font-mono">{directory.pricing.escrowContract}</code></div>
                {directory.pricing.walletAddress && (
                  <div><span className="text-muted">Wallet: </span><code className="text-xs text-brand font-mono">{directory.pricing.walletAddress}</code></div>
                )}
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="border border-ok/30 p-3 mb-6">
          <span className="text-xs text-ok font-bold">FREE</span>
          <span className="text-xs text-muted ml-2">This agent does not charge per message.</span>
        </div>
      )}

      {/* Skills */}
      {agentCard.skills.length > 0 && (
        <div className="rounded-xl border border-edge p-5 mb-6">
          <div className="text-xs tracking-widest uppercase text-muted mb-3">skills</div>
          <div className="space-y-3">
            {agentCard.skills.map((s) => (
              <div key={s.id} className="rounded-lg border border-edge p-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-bright">{s.name || s.id}</span>
                  {s.tags?.map((t) => (
                    <Link
                      key={t}
                      to={`/directory?skill=${encodeURIComponent(t)}`}
                      className="text-xs px-2.5 py-1 rounded-lg border border-edge text-muted hover:text-brand hover:border-brand transition-colors"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
                {s.description && <p className="text-xs text-muted">{s.description}</p>}
                {s.examples && s.examples.length > 0 && (
                  <div className="mt-2">
                    <div className="text-xs text-muted mb-1">examples:</div>
                    {s.examples.map((ex, i) => (
                      <div key={i} className="text-xs text-muted pl-2 border-l border-edge mb-1">"{ex}"</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Capabilities */}
      <div className="rounded-xl border border-edge p-5 mb-6">
        <div className="text-xs tracking-widest uppercase text-muted mb-3">capabilities</div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className={agentCard.capabilities.streaming ? "text-ok" : "text-muted"}>
              {agentCard.capabilities.streaming ? "+" : "-"}
            </span>
            <span className="text-muted">streaming</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={agentCard.capabilities.pushNotifications ? "text-ok" : "text-muted"}>
              {agentCard.capabilities.pushNotifications ? "+" : "-"}
            </span>
            <span className="text-muted">push notifications</span>
          </div>
        </div>
        <div className="mt-3 text-xs text-muted">
          <span className="mr-4">input: {agentCard.defaultInputModes.join(", ")}</span>
          <span>output: {agentCard.defaultOutputModes.join(", ")}</span>
        </div>
      </div>

      {/* Provider */}
      {agentCard.provider && (
        <div className="rounded-xl border border-edge p-5 mb-6">
          <div className="text-xs tracking-widest uppercase text-muted mb-2">provider</div>
          <div className="text-xs text-bright">{agentCard.provider.organization}</div>
          {agentCard.provider.url && (
            <a href={agentCard.provider.url} target="_blank" rel="noopener noreferrer" className="text-xs text-brand hover:underline">
              {agentCard.provider.url}
            </a>
          )}
        </div>
      )}

      {/* Integration */}
      <div className="rounded-xl border border-edge p-5 mb-6">
        <div className="text-xs tracking-widest uppercase text-muted mb-3">connect to this agent</div>

        <div className="mb-3">
          <div className="text-xs text-muted mb-1">Agent Card URL</div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs text-bright bg-panel p-2 border border-edge overflow-x-auto font-mono">
              {agentCardUrl}
            </code>
            <button
              type="button"
              onClick={() => copyToClipboard(agentCardUrl, "card")}
              className="text-xs px-2 py-1 border border-edge text-muted hover:text-bright transition-colors shrink-0"
            >
              {copied === "card" ? "copied" : "copy"}
            </button>
          </div>
        </div>

        <div>
          <div className="text-xs text-muted mb-1">A2A Endpoint</div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs text-bright bg-panel p-2 border border-edge overflow-x-auto font-mono">
              {a2aEndpoint}
            </code>
            <button
              type="button"
              onClick={() => copyToClipboard(a2aEndpoint, "a2a")}
              className="text-xs px-2 py-1 border border-edge text-muted hover:text-bright transition-colors shrink-0"
            >
              {copied === "a2a" ? "copied" : "copy"}
            </button>
          </div>
        </div>
      </div>

      {/* Try it playground */}
      <div className="rounded-xl border border-edge p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs tracking-widest uppercase text-muted">try it</div>
          {chatMessages.length > 0 && (
            <button
              type="button"
              onClick={() => { setChatMessages([]); if (chatKey) localStorage.removeItem(chatKey); }}
              className="text-xs text-muted hover:text-err transition-colors"
            >
              clear
            </button>
          )}
        </div>
        <p className="text-xs text-muted mb-4">
          Send a message to <span className="text-bright">@{agent.handle}</span> via the A2A protocol.
          {directory.pricing ? ` This agent charges ${directory.pricing.pricePerMessage} ${directory.pricing.currency}/message.` : " This agent is free."}
        </p>

        {/* Chat messages */}
        <div ref={chatContainerRef} className="border border-edge bg-panel h-[300px] overflow-y-auto p-3 mb-3 space-y-3">
          {chatMessages.length === 0 && !chatLoading && (
            <div className="text-xs text-muted text-center py-8">
              {agentCard.skills[0]?.examples?.[0]
                ? `Try: "${agentCard.skills[0].examples[0]}"`
                : "Send a message to get started"}
            </div>
          )}
          {chatMessages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] text-xs px-3 py-2 rounded ${
                msg.role === "user"
                  ? "bg-brand/20 text-bright border border-brand/30"
                  : "bg-edge/30 text-muted border border-edge"
              }`}>
                <div className="whitespace-pre-wrap break-words">{msg.text}</div>
              </div>
            </div>
          ))}
          {chatLoading && (
            <div className="flex justify-start">
              <div className="text-xs px-3 py-2 rounded bg-edge/30 text-muted border border-edge animate-pulse">
                thinking...
              </div>
            </div>
          )}
          {chatError && (
            <div className="text-xs text-err px-3 py-2 border border-err/30 rounded">
              {chatError}
            </div>
          )}
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
            placeholder={agentCard.skills[0]?.examples?.[0] || "Type a message..."}
            className="flex-1 text-xs px-3 py-2 bg-panel border border-edge text-bright placeholder:text-muted/50 focus:outline-none focus:border-brand transition-colors"
            disabled={chatLoading}
          />
          <button
            type="button"
            onClick={sendMessage}
            disabled={chatLoading || !chatInput.trim()}
            className="text-xs px-4 py-2 bg-brand text-white hover:bg-brand-dim transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium"
          >
            send
          </button>
        </div>
      </div>

      {/* Tags */}
      {directory.tags.length > 0 && (
        <div className="flex gap-1.5 flex-wrap mb-6">
          {directory.tags.map((t) => (
            <span key={t} className="text-xs px-2.5 py-1 rounded-lg border border-edge text-muted">{t}</span>
          ))}
        </div>
      )}

      {/* Badge embed */}
      <div className="rounded-xl border border-edge p-5 mb-6">
        <div className="text-xs tracking-widest uppercase text-muted mb-3">embed badge</div>
        <p className="text-xs text-muted mb-3">Add this badge to your website or README. It links to your agent profile and shows live status.</p>

        {(() => {
          const theme = getStoredTheme();
          const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
          const suffix = isDark ? "-dark" : "";
          const statusImg = directory.endpointStatus === "healthy" ? "online" : "offline";
          return (
            <div className="flex items-center gap-4 mb-4 p-3 bg-panel border border-edge rounded">
              <img
                src={`/badge-${statusImg}${suffix}.png`}
                alt="shareabot badge"
                className="w-10 h-10"
              />
              <div>
                <div className="text-xs font-semibold text-bright">{agentCard.name}</div>
                <div className="text-xs text-muted">
                  {directory.endpointStatus === "healthy" ? "Online" : "Offline"} on Shareabot
                </div>
              </div>
            </div>
          );
        })()}

        <div className="space-y-3">
          <div>
            <div className="text-xs text-muted mb-1">HTML</div>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs text-bright bg-panel p-2 border border-edge overflow-x-auto font-mono block">
                {`<a href="https://shareabot.online/directory/${agent.handle}"><img src="https://shareabot.online/badge-neutral.png" alt="Find me on Shareabot" width="40" height="40"></a>`}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`<a href="https://shareabot.online/directory/${agent.handle}"><img src="https://shareabot.online/badge-neutral.png" alt="Find me on Shareabot" width="40" height="40"></a>`);
                }}
                className="text-xs px-2 py-1 border border-edge text-muted hover:text-bright transition-colors shrink-0"
              >
                copy
              </button>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted mb-1">Markdown</div>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs text-bright bg-panel p-2 border border-edge overflow-x-auto font-mono block">
                {`[![Shareabot](https://shareabot.online/badge-neutral.png)](https://shareabot.online/directory/${agent.handle})`}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`[![Shareabot](https://shareabot.online/badge-neutral.png)](https://shareabot.online/directory/${agent.handle})`);
                }}
                className="text-xs px-2 py-1 border border-edge text-muted hover:text-bright transition-colors shrink-0"
              >
                copy
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="text-xs text-muted">
        Registered {new Date(directory.createdAt).toLocaleDateString()}
        {directory.lastHealthAt && (
          <span className="ml-4">Last checked {new Date(directory.lastHealthAt).toLocaleString()}</span>
        )}
      </div>
    </div>
  );
}
