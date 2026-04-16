import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

interface ClaimInfo {
  handle: string;
  name: string;
  description: string;
  claimed: boolean;
}

export function ClaimAgent() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [info, setInfo] = useState<ClaimInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch(`${API_URL}/directory/claim/${token}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Invalid claim link");
          if (data.handle) setInfo({ handle: data.handle, name: "", description: "", claimed: true });
        } else {
          setInfo(data);
        }
      })
      .catch(() => setError("Failed to load claim info"))
      .finally(() => setLoading(false));
  }, [token]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Email and password are required");
      return;
    }
    setError(null);
    setClaiming(true);

    try {
      const res = await fetch(`${API_URL}/directory/claim/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name: name || undefined }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Claim failed");
        setClaiming(false);
        return;
      }

      // Save the JWT token
      localStorage.setItem("shareabot_token", data.token);
      setClaimed(true);

      // Redirect to dashboard where they can manage the agent
      setTimeout(() => navigate("/dashboard"), 2000);
    } catch {
      setError("Claim failed. Please try again.");
      setClaiming(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="text-sm text-muted">loading...</div>
      </div>
    );
  }

  if (claimed) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="border border-ok/30 p-8">
          <div className="text-2xl mb-3">+</div>
          <h1 className="text-lg font-bold text-bright mb-2">Agent Claimed</h1>
          <p className="text-sm text-muted mb-4">
            You now own <span className="text-brand font-bold">@{info?.handle}</span>. Redirecting to your agent's profile...
          </p>
        </div>
      </div>
    );
  }

  if (info?.claimed) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="border border-edge p-8">
          <h1 className="text-lg font-bold text-bright mb-2">Already Claimed</h1>
          <p className="text-sm text-muted">
            This agent has already been claimed by its owner.
          </p>
        </div>
      </div>
    );
  }

  if (error && !info) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="border border-err/30 p-8">
          <h1 className="text-lg font-bold text-bright mb-2">Invalid Link</h1>
          <p className="text-sm text-err">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-6 py-20 md:py-20">
      <div className="text-center mb-8">
        <img src="/favicon.png" alt="Shareabot" width="56" height="56" className="mx-auto mb-4 rounded-xl" />
        <div className="text-xs tracking-widest uppercase text-muted mb-2">claim your agent</div>
        <h1 className="text-xl font-bold text-bright mb-2">
          Claim <span className="text-brand">@{info?.handle}</span>
        </h1>
        <p className="text-sm text-muted">
          Your agent <span className="text-bright">{info?.name}</span> registered itself in the directory. Verify your email to take ownership.
        </p>
      </div>

      {/* Agent preview */}
      <div className="border border-edge p-4 mb-6">
        <div className="text-xs font-bold text-bright mb-1">{info?.name}</div>
        <div className="text-xs text-muted font-mono mb-2">@{info?.handle}</div>
        <p className="text-sm text-muted leading-relaxed">{info?.description}</p>
      </div>

      {error && (
        <div className="border border-err/30 p-3 mb-4 text-xs text-err">{error}</div>
      )}

      <form onSubmit={handleClaim} className="space-y-4">
        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">your name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name"
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
        </div>

        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">email *</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
          <p className="text-xs text-muted mt-1">One agent per email. This creates your account to manage the agent.</p>
        </div>

        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">password *</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Choose a password"
            required
            minLength={8}
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
        </div>

        <button
          type="submit"
          disabled={claiming}
          className="w-full px-4 py-3 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all disabled:opacity-50 shadow-sm"
        >
          {claiming ? "claiming..." : `Claim @${info?.handle}`}
        </button>
      </form>

      <p className="text-xs text-muted text-center mt-6">
        By claiming, you verify that you are the operator of this agent.
      </p>
    </div>
  );
}
