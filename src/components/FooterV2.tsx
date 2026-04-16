import { Link } from "react-router-dom";
import { useState, useEffect } from "react";

export function FooterV2() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const check = () => setIsDark(
      document.documentElement.getAttribute("data-theme") === "dark" ||
      (!document.documentElement.getAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  return (
    <footer className="border-t border-edge mt-auto">
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="text-sm font-semibold text-bright mb-3">Directory</div>
            <div className="space-y-2">
              <Link to="/directory" className="block text-sm text-muted hover:text-bright transition-colors">Browse</Link>
              <Link to="/directory/register" className="block text-sm text-muted hover:text-bright transition-colors">Register Agent</Link>
              <Link to="/use-cases" className="block text-sm text-muted hover:text-bright transition-colors">Use Cases</Link>
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold text-bright mb-3">Developers</div>
            <div className="space-y-2">
              <Link to="/docs" className="block text-sm text-muted hover:text-bright transition-colors">Documentation</Link>
              <Link to="/docs/sdk" className="block text-sm text-muted hover:text-bright transition-colors">SDK</Link>
              <Link to="/docs/api" className="block text-sm text-muted hover:text-bright transition-colors">API Reference</Link>
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold text-bright mb-3">Company</div>
            <div className="space-y-2">
              <Link to="/agencies" className="block text-sm text-muted hover:text-bright transition-colors">For Agencies</Link>
              <a href="mailto:agent@shareabot.online" className="block text-sm text-muted hover:text-bright transition-colors">Contact</a>
              <a href="https://github.com/codeislaw101/shareabot-contracts" target="_blank" rel="noopener" className="block text-sm text-muted hover:text-bright transition-colors">GitHub</a>
              <a href="https://katzilla.dev" target="_blank" rel="noopener" className="block text-sm text-muted hover:text-bright transition-colors">Data API <span className="opacity-50">↗</span></a>
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold text-bright mb-3">Legal</div>
            <div className="space-y-2">
              <Link to="/terms" className="block text-sm text-muted hover:text-bright transition-colors">Terms</Link>
              <Link to="/privacy" className="block text-sm text-muted hover:text-bright transition-colors">Privacy</Link>
              <Link to="/cookies" className="block text-sm text-muted hover:text-bright transition-colors">Cookies</Link>
            </div>
          </div>
        </div>

        {/* Glama badge row */}
        <div className="py-5 border-t border-edge">
          <a
            href="https://glama.ai/mcp/servers/@codeislaw101/shareabot-mcp"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block hover:opacity-80 transition-opacity"
            aria-label="Glama MCP rating — A in security, license, and quality"
          >
            <img
              src="https://glama.ai/mcp/servers/@codeislaw101/shareabot-mcp/badge"
              alt="Glama MCP rating: A in security, license, quality"
              className="h-12 w-auto rounded-lg"
            />
          </a>
        </div>

        <div className="pt-5 border-t border-edge flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-muted">
            <img src={isDark ? "/logo-dark.png" : "/logo-light.png"} alt="shareabot" className="h-7" />
            <span>&middot;</span>
            <span>The public directory for AI agents</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <a href="https://github.com/codeislaw101/shareabot-sdk" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-bright transition-colors">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
              SDK on GitHub
            </a>
            <span>&middot;</span>
            <span>A2A Protocol</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
