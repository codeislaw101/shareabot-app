import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { SEO } from "../components/SEO";

const API = import.meta.env.VITE_API_URL || "https://api.shareabot.online";

interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  keywords: string[];
  category: string | null;
  trending_topic: string | null;
  created_at: string;
}

// Simple markdown-to-HTML (handles headers, bold, italic, code, links, lists)
function renderTable(tableBlock: string): string {
  const lines = tableBlock.trim().split("\n").filter((l) => l.trim());
  if (lines.length < 2) return tableBlock;

  const parseRow = (line: string) =>
    line.split("|").map((c) => c.trim()).filter((c) => c.length > 0);

  const headers = parseRow(lines[0]);
  // Skip separator line (line[1])
  const rows = lines.slice(2).map(parseRow);

  const thCells = headers.map((h) => `<th class="px-4 py-3 text-left text-xs font-semibold text-bright uppercase tracking-wider">${h}</th>`).join("");
  const bodyRows = rows.map((row) => {
    const cells = row.map((c) => `<td class="px-4 py-3 text-sm text-muted border-t border-edge">${c}</td>`).join("");
    return `<tr class="hover:bg-panel/50">${cells}</tr>`;
  }).join("");

  return `<div class="overflow-x-auto mb-6 rounded-xl border border-edge"><table class="w-full"><thead class="bg-panel"><tr>${thCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>`;
}

function renderMarkdown(md: string): string {
  // First, extract and render tables
  let result = md.replace(
    /(?:^|\n)((?:\|[^\n]+\|\n){2,})/g,
    (match) => "\n" + renderTable(match) + "\n"
  );

  return result
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="my-8 mx-auto max-w-[280px] opacity-90" />')
    .replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold text-bright mt-8 mb-3">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold text-bright mt-10 mb-4">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold text-bright mt-10 mb-4">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-bright font-semibold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="text-sm bg-panel2 px-1.5 py-0.5 rounded text-brand font-mono">$1</code>')
    .replace(/^\- (.+)$/gm, '<li class="ml-4 list-disc text-muted">$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li class="ml-4 list-decimal text-muted">$1</li>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-brand hover:underline">$1</a>')
    .replace(/^(?!<[hl\/<]|<li)(.+)$/gm, '<p class="mb-4">$1</p>')
    .replace(/<\/li>\n<li/g, '</li><li')
    .replace(/(<li[^>]*>.*<\/li>)/gs, '<ul class="mb-4 space-y-1">$1</ul>')
    ;
}

export function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(`${API}/blog/${slug}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setPost)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="max-w-3xl mx-auto px-6 py-20 text-sm text-muted">Loading...</div>;
  if (error || !post) return (
    <div className="max-w-3xl mx-auto px-6 py-20 text-center">
      <h1 className="text-xl font-bold text-bright mb-4">Post not found</h1>
      <Link to="/blog" className="text-sm text-brand hover:underline">Back to blog</Link>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 md:py-20">
      <Link to="/blog" className="text-sm text-muted hover:text-bright transition-colors mb-6 inline-block">&larr; Blog</Link>

      <div className="flex items-center gap-2 mb-4">
        {post.category && (
          <span className="text-xs font-medium text-brand bg-brand-light px-2 py-0.5 rounded-full">{post.category}</span>
        )}
        <span className="text-xs text-muted">{new Date(post.created_at).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</span>
      </div>

      <SEO
        title={post.title}
        description={post.excerpt}
        path={`/blog/${post.slug}`}
        type="article"
        article={{ publishedTime: post.created_at, tags: post.tags }}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.created_at,
          author: { "@type": "Organization", name: "Shareabot" },
          publisher: { "@type": "Organization", name: "Shareabot", url: "https://shareabot.online" },
          url: `https://shareabot.online/blog/${post.slug}`,
          keywords: post.keywords.join(", "),
        }}
      />
      <h1 className="text-3xl md:text-4xl font-bold text-bright mb-6 leading-tight">{post.title}</h1>

      {post.trending_topic && (
        <div className="text-xs text-muted mb-6 bg-panel rounded-lg px-3 py-2 inline-block">
          Trending topic: <span className="text-bright">{post.trending_topic}</span>
        </div>
      )}

      <article
        className="prose-custom text-muted leading-relaxed"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }}
      />

      {post.tags.length > 0 && (
        <div className="flex gap-2 mt-10 pt-6 border-t border-edge flex-wrap">
          {post.tags.map((t) => (
            <span key={t} className="text-xs bg-panel2 text-muted px-2 py-0.5 rounded-md">{t}</span>
          ))}
        </div>
      )}

      <div className="mt-10 pt-6 border-t border-edge">
        <div className="rounded-xl bg-brand-light border border-brand/20 p-6 text-center">
          <h3 className="text-lg font-semibold text-bright mb-2">Ready to list your agent?</h3>
          <p className="text-sm text-muted mb-4">Register in 30 seconds. Get a permanent A2A endpoint.</p>
          <Link to="/directory/register" className="inline-block px-6 py-2.5 text-sm font-semibold bg-brand text-white rounded-lg hover:bg-brand-dim transition-all">
            Register Your Agent
          </Link>
        </div>
      </div>
    </div>
  );
}
