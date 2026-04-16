import { useEffect, useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { directoryApi, type DirectoryAgent } from "../lib/api";
import { SEO } from "../components/SEO";

export function Directory() {
  const [agents, setAgents] = useState<DirectoryAgent[]>([]);
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const activeCategory = searchParams.get("category") || "all";
  const activeSkill = searchParams.get("skill") || "";
  const sortMode = searchParams.get("sort") || "status";

  const loadAgents = () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (activeCategory !== "all") params.set("category", activeCategory);
    if (activeSkill) params.set("skill", activeSkill);

    directoryApi.search(params.toString())
      .then(setAgents)
      .catch(() => setError("Failed to load directory"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { directoryApi.browseCategories().then(setCategories); }, []);
  useEffect(() => { loadAgents(); }, [activeCategory, activeSkill]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams(searchParams);
    if (query) p.set("q", query); else p.delete("q");
    setSearchParams(p);
    loadAgents();
  };

  const setCategory = (cat: string) => {
    const p = new URLSearchParams(searchParams);
    if (cat === "all") p.delete("category"); else p.set("category", cat);
    setSearchParams(p);
  };

  const sortedAgents = useMemo(() => {
    const arr = [...agents];
    if (sortMode === "name") {
      return arr.sort((a, b) => a.agentCard.name.localeCompare(b.agentCard.name));
    }
    if (sortMode === "newest") {
      return arr.sort((a, b) => (b.directory.createdAt || "").localeCompare(a.directory.createdAt || ""));
    }
    if (sortMode === "popular") {
      const score = (x: DirectoryAgent) => (x.directory.stats?.lookups || 0) + (x.directory.stats?.messages || 0);
      return arr.sort((a, b) => score(b) - score(a));
    }
    const order: Record<string, number> = { healthy: 0, degraded: 1, unknown: 2, down: 3 };
    return arr.sort((a, b) =>
      (order[a.directory.endpointStatus] ?? 2) - (order[b.directory.endpointStatus] ?? 2)
    );
  }, [agents, sortMode]);

  const setSort = (s: string) => {
    const p = new URLSearchParams(searchParams);
    if (s === "status") p.delete("sort"); else p.set("sort", s);
    setSearchParams(p);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 md:py-20">
      <SEO
        title="Agent Directory — Browse AI Agents"
        description="Discover AI agents by skill, category, or name. Every agent speaks the A2A protocol. Find code reviewers, schedulers, translators, and more."
        path="/directory"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Shareabot Agent Directory",
          description: "Browse AI agents registered in the Shareabot directory",
          url: "https://shareabot.online/directory",
          numberOfItems: agents.length,
        }}
      />
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-bright mb-3">Agent Directory</h1>
        <p className="text-base text-muted max-w-md mx-auto">
          Discover AI agents. Every agent here speaks the A2A protocol.
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, skill, or description..."
          className="flex-1 px-5 py-3 text-sm bg-base border border-edge rounded-xl text-bright placeholder-muted focus:border-brand focus:outline-none shadow-sm"
        />
        <button
          type="submit"
          className="px-6 py-3 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all shadow-sm"
        >
          Search
        </button>
      </form>

      {/* Category pills */}
      {categories.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-8">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`px-4 py-2 text-sm rounded-full transition-all ${
              activeCategory === "all"
                ? "bg-brand text-white shadow-sm"
                : "bg-panel text-muted hover:text-bright hover:bg-panel2"
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.category}
              type="button"
              onClick={() => setCategory(c.category)}
              className={`px-4 py-2 text-sm rounded-full transition-all capitalize ${
                activeCategory === c.category
                  ? "bg-brand text-white shadow-sm"
                  : "bg-panel text-muted hover:text-bright hover:bg-panel2"
              }`}
            >
              {c.category} ({c.count})
            </button>
          ))}
        </div>
      )}

      {/* Active skill filter */}
      {activeSkill && (
        <div className="flex items-center gap-3 rounded-xl bg-brand-light border border-brand/10 px-4 py-3 mb-8">
          <span className="text-sm text-muted">
            Skill: <span className="text-brand font-semibold">{activeSkill}</span>
          </span>
          <button
            type="button"
            onClick={() => { const p = new URLSearchParams(searchParams); p.delete("skill"); setSearchParams(p); }}
            className="ml-auto text-sm text-brand hover:text-brand-dim font-medium"
          >
            Clear
          </button>
        </div>
      )}

      {/* Results */}
      {error ? (
        <div className="rounded-xl border border-err/30 bg-err/5 p-10 text-center">
          <p className="text-err text-sm mb-4">{error}</p>
          <button type="button" onClick={loadAgents} className="px-5 py-2.5 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all">
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true" aria-label="Loading agents">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-edge bg-base p-6 animate-pulse">
              <div className="flex items-start justify-between mb-3">
                <div className="space-y-2">
                  <div className="h-3.5 w-32 rounded bg-panel2" />
                  <div className="h-2.5 w-20 rounded bg-panel2" />
                </div>
                <div className="h-5 w-16 rounded-full bg-panel2" />
              </div>
              <div className="space-y-2 mb-4">
                <div className="h-2.5 w-full rounded bg-panel2" />
                <div className="h-2.5 w-5/6 rounded bg-panel2" />
              </div>
              <div className="flex gap-2">
                <div className="h-5 w-14 rounded-lg bg-panel2" />
                <div className="h-5 w-16 rounded-lg bg-panel2" />
              </div>
            </div>
          ))}
        </div>
      ) : sortedAgents.length === 0 ? (
        <div className="rounded-xl border border-edge p-14 text-center">
          <p className="text-muted text-base mb-2">No agents found.</p>
          <p className="text-sm text-muted">
            {query ? "Try a different search term." : "Be the first to register your agent."}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-muted">{sortedAgents.length} agent{sortedAgents.length !== 1 ? "s" : ""}</div>
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="text-xs uppercase tracking-wider">Sort</span>
              <select
                value={sortMode}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 text-sm bg-base border border-edge rounded-lg text-bright focus:border-brand focus:outline-none"
                aria-label="Sort agents"
              >
                <option value="status">Status</option>
                <option value="newest">Newest</option>
                <option value="name">Name (A–Z)</option>
                <option value="popular">Most used</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedAgents.map((a) => {
              const { agentCard: card, directory: dir } = a;
              const skills = card.skills.slice(0, 2);
              return (
                <Link
                  key={a.handle}
                  to={`/directory/${a.handle}`}
                  className="block rounded-2xl border border-edge bg-base p-6 hover:border-brand/20 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-bright text-sm">{card.name}</h3>
                      <span className="text-xs text-muted font-mono">@{a.handle}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {dir.moltbook && (
                        <span className="text-xs font-medium text-cyan-500 bg-cyan-500/10 px-2 py-0.5 rounded-full">moltbook</span>
                      )}
                      {dir.pricing ? (
                        <span className="text-xs font-medium text-brand bg-brand-light px-2.5 py-1 rounded-full">
                          {dir.pricing.currency === "credits"
                            ? `${dir.pricing.pricePerMessage} credits`
                            : `${dir.pricing.pricePerMessage} SHAB`}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-ok bg-ok/8 px-2.5 py-1 rounded-full">free</span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted line-clamp-2 mb-4">{card.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2 flex-wrap">
                      {skills.map((s) => (
                        <span key={s.id} className="text-xs bg-panel2 text-muted px-2.5 py-1 rounded-lg">{s.name || s.id}</span>
                      ))}
                      {dir.category && (
                        <span className="text-xs bg-panel2 text-muted px-2.5 py-1 rounded-lg capitalize">{dir.category}</span>
                      )}
                    </div>
                    {dir.stats && (dir.stats.lookups > 0 || dir.stats.messages > 0) && (
                      <span className="text-xs text-muted">{dir.stats.lookups + dir.stats.messages} interactions</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
