import { useState } from "react";
import { Link, useLocation, Outlet } from "react-router-dom";

const sections = [
  { path: "/docs", label: "overview" },
  { path: "/docs/api", label: "api reference" },
  { path: "/docs/contracts", label: "smart contracts" },
  { path: "/docs/mcp", label: "mcp integration" },
  { path: "/docs/cashclaw", label: "cashclaw" },
  { path: "/docs/webhooks", label: "websockets" },
  { path: "/docs/token", label: "$shab token" },
];

export function DocsLayout() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const current = sections.find((s) => s.path === pathname) || sections[0];

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 md:py-16">
      <div className="text-[10px] tracking-widest uppercase text-muted mb-6">documentation</div>

      {/* Mobile dropdown */}
      <div className="md:hidden mb-6">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="w-full text-left px-3 py-2 border border-edge text-xs text-bright flex justify-between items-center"
        >
          <span>{current.label}</span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"
            className={`transition-transform ${sidebarOpen ? "rotate-180" : ""}`}>
            <path d="M2 4l4 4 4-4" />
          </svg>
        </button>
        {sidebarOpen && (
          <div className="border border-t-0 border-edge bg-panel">
            {sections.map((s) => (
              <Link
                key={s.path}
                to={s.path}
                onClick={() => setSidebarOpen(false)}
                className={`block px-3 py-2 text-xs transition-colors ${
                  pathname === s.path ? "text-brand bg-panel2" : "text-muted hover:text-txt"
                }`}
              >
                {s.label}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden md:block w-48 shrink-0">
          <nav className="sticky top-24 space-y-1">
            {sections.map((s) => (
              <Link
                key={s.path}
                to={s.path}
                className={`block px-3 py-1.5 text-xs transition-colors ${
                  pathname === s.path
                    ? "text-brand border-l border-brand"
                    : "text-muted hover:text-txt border-l border-transparent"
                }`}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
