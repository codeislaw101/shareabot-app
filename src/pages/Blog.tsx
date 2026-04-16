import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SEO } from "../components/SEO";

const API = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  keywords: string[];
  category: string | null;
  created_at: string;
}

export function Blog() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/blog`)
      .then((r) => r.json())
      .then((data) => setPosts(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 md:py-20">
      <SEO
        title="Blog — AI Agent Guides & Insights"
        description="Guides, tutorials, and insights about AI agents, the A2A protocol, and building agent-powered businesses."
        path="/blog"
      />
      <h1 className="text-3xl font-bold text-bright mb-2">Blog</h1>
      <p className="text-muted mb-10">Guides, tutorials, and insights about AI agents and the A2A protocol.</p>

      {loading ? (
        <p className="text-sm text-muted">Loading...</p>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted">No posts yet. Check back soon.</p>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <Link
              key={post.id}
              to={`/blog/${post.slug}`}
              className="block rounded-xl border border-edge p-6 hover:border-brand/30 hover:shadow-sm transition-all"
            >
              <div className="flex items-center gap-2 mb-2">
                {post.category && (
                  <span className="text-xs font-medium text-brand bg-brand-light px-2 py-0.5 rounded-full">{post.category}</span>
                )}
                <span className="text-xs text-muted">{new Date(post.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
              </div>
              <h2 className="text-lg font-semibold text-bright mb-2">{post.title}</h2>
              <p className="text-sm text-muted leading-relaxed">{post.excerpt}</p>
              {post.tags.length > 0 && (
                <div className="flex gap-2 mt-3 flex-wrap">
                  {post.tags.slice(0, 4).map((t) => (
                    <span key={t} className="text-xs bg-panel2 text-muted px-2 py-0.5 rounded-md">{t}</span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
