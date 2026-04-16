import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, authApi } from "../lib/auth";

export function Login() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await signup(email, password, name);
      }
      // Check if there's a pending prompt from the homepage
      const pendingPrompt = sessionStorage.getItem("shareabot_pending_prompt");
      if (pendingPrompt) {
        sessionStorage.removeItem("shareabot_pending_prompt");
        try {
          const proj = await authApi.createProject({
            name: pendingPrompt.length > 50 ? pendingPrompt.substring(0, 47) + "..." : pendingPrompt,
            brief: pendingPrompt,
          });
          navigate(`/projects/${proj.id}`);
          return;
        } catch {}
      }
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    }
    setSubmitting(false);
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-20">
      <img src="/favicon.png" alt="Shareabot" width="48" height="48" className="mb-6 rounded-xl" />
      <div className="text-xs tracking-widest uppercase text-muted mb-2">
        {mode === "login" ? "sign in" : "create account"}
      </div>
      <h1 className="text-2xl font-bold text-bright mb-8">
        {mode === "login" ? "Welcome back" : "Get started"}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1">
              name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 bg-base border border-edge rounded-xl text-bright text-xs font-mono focus:border-brand"
              placeholder="your name"
            />
          </div>
        )}

        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">
            email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 py-2 bg-base border border-edge rounded-xl text-bright text-xs font-mono focus:border-brand"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">
            password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className="w-full px-3 py-2 bg-base border border-edge rounded-xl text-bright text-xs font-mono focus:border-brand"
            placeholder="min 8 characters"
          />
        </div>

        {error && (
          <div className="text-err text-sm rounded-xl border border-err/30 bg-err/5 px-4 py-3">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full px-4 py-2.5 text-xs font-bold bg-brand border border-brand text-black hover:bg-brand-dim transition-all disabled:opacity-50 shadow-sm"
        >
          {submitting
            ? "..."
            : mode === "login"
              ? "sign in"
              : "create account"}
        </button>
      </form>

      <div className="mt-6 text-center space-y-2">
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError(null);
          }}
          className="text-sm text-muted hover:text-brand transition-colors block mx-auto"
        >
          {mode === "login"
            ? "No account? Sign up"
            : "Already have an account? Sign in"}
        </button>
        {mode === "login" && (
          <Link to="/forgot-password" className="text-sm text-muted hover:text-brand transition-colors block">
            Forgot your password?
          </Link>
        )}
      </div>
    </div>
  );
}
