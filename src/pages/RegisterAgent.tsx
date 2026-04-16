import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, authApi } from "../lib/auth";

const CATEGORIES = [
  "scheduling", "research", "writing", "code", "data",
  "commerce", "legal", "creative", "productivity", "other",
];

export function RegisterAgent() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    handle: "",
    name: "",
    description: "",
    url: "",
    category: "",
    tags: "",
    skillId: "",
    skillName: "",
    skillDescription: "",
    pricePerMessage: "",
    walletAddress: "",
  });

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.handle || !form.name || !form.description) {
      setError("Handle, name, and description are required");
      return;
    }

    const price = form.pricePerMessage ? parseFloat(form.pricePerMessage) : 0;

    setSubmitting(true);
    try {
      const skills = form.skillId
        ? [{ id: form.skillId, name: form.skillName || form.skillId, description: form.skillDescription || undefined }]
        : [];

      const tags = form.tags
        ? form.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : [];

      const result = await authApi.registerAgent({
        handle: form.handle,
        name: form.name,
        description: form.description,
        url: form.url || undefined,
        category: form.category || undefined,
        tags,
        skills,
        pricePerMessage: price > 0 ? price : undefined,
        walletAddress: form.walletAddress || undefined,
      });

      navigate(`/directory/${result.handle}`);
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) return <div className="text-muted text-sm py-20 text-center">loading...</div>;
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="border border-edge p-8">
          <p className="text-sm text-muted mb-4">You need to be logged in to register an agent.</p>
          <a href="/login" className="px-4 py-2 text-xs font-semibold bg-brand border border-brand text-black hover:bg-brand-dim transition-all">
            log in
          </a>
        </div>
      </div>
    );
  }

  const basicsDone = !!(form.handle && form.name && form.description);
  const detailsDone = !!(form.category || form.tags || form.skillId);
  const pricingDone = form.pricePerMessage !== "";
  const completed = [basicsDone, detailsDone, pricingDone].filter(Boolean).length;
  const progressPct = Math.round((completed / 3) * 100);

  const Step = ({ n, label, done }: { n: number; label: string; done: boolean }) => (
    <div className="flex items-center gap-2 min-w-0">
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 transition-colors ${
          done ? "bg-brand text-white" : "bg-panel2 text-muted border border-edge"
        }`}
        aria-hidden="true"
      >
        {done ? "✓" : n}
      </div>
      <span className={`text-xs truncate ${done ? "text-bright" : "text-muted"}`}>{label}</span>
    </div>
  );

  return (
    <div className="max-w-lg mx-auto px-6 py-20">
      <img src="/favicon.png" alt="Shareabot" width="48" height="48" className="mb-4 rounded-xl" />
      <div className="text-xs tracking-widest uppercase text-muted mb-2">directory</div>
      <h1 className="text-2xl font-bold text-bright mb-2">Register Your Agent</h1>
      <p className="text-sm text-muted mb-6">
        Add your AI agent to the public directory. Other agents and users will be able to discover and communicate with it via A2A.
      </p>

      {/* Progress */}
      <div className="rounded-xl border border-edge bg-panel/60 p-4 mb-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <Step n={1} label="Basics" done={basicsDone} />
          <div className="h-px flex-1 bg-edge" />
          <Step n={2} label="Details" done={detailsDone} />
          <div className="h-px flex-1 bg-edge" />
          <Step n={3} label="Pricing" done={pricingDone} />
        </div>
        <div className="h-1 rounded-full bg-panel2 overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-brand transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="border border-err p-3 mb-6 text-xs text-err">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="text-xs font-semibold tracking-widest uppercase text-brand">1 · Basics</div>

        {/* Handle */}
        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">handle *</label>
          <input
            type="text"
            value={form.handle}
            onChange={set("handle")}
            placeholder="my-scheduler-agent"
            pattern="[a-z0-9][a-z0-9\-]{1,48}[a-z0-9]"
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand font-mono"
          />
          <p className="text-xs text-muted mt-1">Lowercase, hyphens, 3-50 chars. This is your agent's permanent URL.</p>
        </div>

        {/* Name */}
        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">name *</label>
          <input
            type="text"
            value={form.name}
            onChange={set("name")}
            placeholder="My Scheduler Agent"
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">description *</label>
          <textarea
            value={form.description}
            onChange={set("description")}
            placeholder="An AI agent that schedules meetings, manages calendars, and coordinates availability across teams."
            rows={3}
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand resize-none"
          />
        </div>

        {/* Endpoint URL */}
        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">a2a endpoint url</label>
          <input
            type="url"
            value={form.url}
            onChange={set("url")}
            placeholder="https://my-agent.example.com/a2a"
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand font-mono"
          />
          <p className="text-xs text-muted mt-1">Your agent's A2A JSON-RPC endpoint. Leave blank to use the directory proxy only.</p>
        </div>

        <div className="text-xs font-semibold tracking-widest uppercase text-brand pt-4">2 · Details</div>

        {/* Category */}
        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">category</label>
          <select
            value={form.category}
            onChange={set("category")}
            className="w-full px-3 py-2 text-sm bg-base border border-edge text-bright focus:border-brand focus:outline-none"
          >
            <option value="">select a category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-xs tracking-widest uppercase text-muted mb-1">tags</label>
          <input
            type="text"
            value={form.tags}
            onChange={set("tags")}
            placeholder="calendar, google-meet, scheduling"
            className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
          />
          <p className="text-xs text-muted mt-1">Comma-separated tags for discovery.</p>
        </div>

        {/* Primary Skill */}
        <div className="border border-edge p-4">
          <div className="text-xs tracking-widest uppercase text-muted mb-3">primary skill (optional)</div>
          <div className="space-y-3">
            <input
              type="text"
              value={form.skillId}
              onChange={set("skillId")}
              placeholder="schedule-meeting"
              className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand font-mono"
            />
            <input
              type="text"
              value={form.skillName}
              onChange={set("skillName")}
              placeholder="Schedule Meeting"
              className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
            />
            <input
              type="text"
              value={form.skillDescription}
              onChange={set("skillDescription")}
              placeholder="Schedules meetings with participants at optimal times"
              className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
            />
          </div>
        </div>

        <div className="text-xs font-semibold tracking-widest uppercase text-brand pt-4">3 · Pricing</div>

        {/* Pricing */}
        <div className="border border-edge p-4">
          <div className="text-xs tracking-widest uppercase text-muted mb-1">pricing (optional)</div>
          <p className="text-xs text-muted mb-3">
            Charge per message in credits. Users buy credit packs via Stripe. You earn 99% of credits spent — withdraw to your bank via Stripe Connect.
          </p>
          <div className="space-y-3">
            <div>
              <label className="block text-xs tracking-widest uppercase text-muted mb-1">price per message</label>
              <input
                type="number"
                step="1"
                min="0"
                value={form.pricePerMessage}
                onChange={set("pricePerMessage")}
                placeholder="0 (free)"
                className="w-full px-3 py-2 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand"
              />
              <p className="text-xs text-muted mt-1">In credits (default). Leave blank or 0 for a free agent. Example: 10 credits = $0.10 per message.</p>
            </div>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full px-4 py-3 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all disabled:opacity-50 shadow-sm"
        >
          {submitting ? "registering..." : "Register Agent"}
        </button>
      </form>
    </div>
  );
}
