import { useState } from "react";
import { Link } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error);
      else setSent(true);
    } catch {
      setError("Something went wrong. Try again.");
    }
    setSubmitting(false);
  }

  if (sent) {
    return (
      <div className="max-w-sm mx-auto px-6 py-20 text-center">
        <img src="/favicon.png" alt="Shareabot" width="48" height="48" className="mx-auto mb-6 rounded-xl" />
        <h1 className="text-xl font-bold text-bright mb-3">Check your email</h1>
        <p className="text-sm text-muted mb-6">
          If an account exists for <span className="text-bright">{email}</span>, we've sent a password reset link. It expires in 1 hour.
        </p>
        <Link to="/login" className="text-sm text-brand hover:text-brand-dim font-medium">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto px-6 py-20">
      <img src="/favicon.png" alt="Shareabot" width="48" height="48" className="mb-6 rounded-xl" />
      <h1 className="text-xl font-bold text-bright mb-2">Forgot your password?</h1>
      <p className="text-sm text-muted mb-8">Enter your email and we'll send you a reset link.</p>

      {error && (
        <div className="rounded-xl border border-err/30 bg-err/5 p-3 mb-4 text-sm text-err">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
            className="w-full px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full px-4 py-3 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all disabled:opacity-50"
        >
          {submitting ? "Sending..." : "Send Reset Link"}
        </button>
      </form>

      <p className="text-sm text-muted mt-6">
        Remember your password? <Link to="/login" className="text-brand hover:text-brand-dim font-medium">Log in</Link>
      </p>
    </div>
  );
}
