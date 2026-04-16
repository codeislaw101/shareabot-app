import { useEffect } from "react";

interface SEOProps {
  title: string;
  description: string;
  path?: string;
  type?: "website" | "article";
  article?: {
    publishedTime?: string;
    tags?: string[];
  };
  jsonLd?: Record<string, any>;
}

export function SEO({ title, description, path = "", type = "website", article, jsonLd }: SEOProps) {
  const fullTitle = title.includes("Shareabot") ? title : `${title} | Shareabot`;
  const url = `https://shareabot.online${path}`;
  const image = "https://shareabot.online/favicon.png";

  useEffect(() => {
    // Update document title
    document.title = fullTitle;

    // Update or create meta tags
    const metas: Record<string, string> = {
      description,
      "og:title": fullTitle,
      "og:description": description,
      "og:url": url,
      "og:type": type,
      "og:image": image,
      "og:site_name": "Shareabot",
      "twitter:card": "summary",
      "twitter:title": fullTitle,
      "twitter:description": description,
      "twitter:image": image,
    };

    if (article?.publishedTime) {
      metas["article:published_time"] = article.publishedTime;
    }
    if (article?.tags) {
      metas["article:tag"] = article.tags.join(", ");
    }

    for (const [key, value] of Object.entries(metas)) {
      const isOg = key.startsWith("og:") || key.startsWith("article:");
      const attr = isOg ? "property" : "name";
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", value);
    }

    // Update canonical
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;

    // Add JSON-LD structured data
    if (jsonLd) {
      const existingLd = document.querySelector('script[data-seo-jsonld]');
      if (existingLd) existingLd.remove();
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-seo-jsonld", "true");
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const ld = document.querySelector('script[data-seo-jsonld]');
      if (ld) ld.remove();
    };
  }, [fullTitle, description, url, type, jsonLd]);

  return null;
}
