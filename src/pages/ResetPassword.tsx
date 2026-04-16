import { useState } from "react";
import { useParams, Link } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

export function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error);
      else setDone(true);
    } catch {
      setError("Something went wrong. Try again.");
    }
    setSubmitting(false);
  }

  if (done) {
    return (
      <div className="max-w-sm mx-auto px-6 py-20 text-center">
        <img src="/favicon.png" alt="Shareabot" width="48" height="48" className="mx-auto mb-6 rounded-xl" />
        <h1 className="text-xl font-bold text-bright mb-3">Password updated</h1>
        <p className="text-sm text-muted mb-6">You can now log in with your new password.</p>
        <Link
          to="/login"
          className="inline-block px-6 py-2.5 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all"
        >
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto px-6 py-20">
      <img src="/favicon.png" alt="Shareabot" width="48" height="48" className="mb-6 rounded-xl" />
      <h1 className="text-xl font-bold text-bright mb-2">Set new password</h1>
      <p className="text-sm text-muted mb-8">Choose a new password for your account.</p>

      {error && (
        <div className="rounded-xl border border-err/30 bg-err/5 p-3 mb-4 text-sm text-err">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">New password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            placeholder="At least 8 characters"
            className="w-full px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
        </div>
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">Confirm password</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={8}
            placeholder="Type it again"
            className="w-full px-4 py-2.5 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full px-4 py-3 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all disabled:opacity-50"
        >
          {submitting ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
