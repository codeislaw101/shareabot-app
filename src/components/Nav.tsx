import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";

export function Nav() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, loading } = useAuth();
  const isAdmin = !!localStorage.getItem("shareabot_admin_secret");

  const linkClass = (path: string) =>
    `text-xs transition-colors whitespace-nowrap ${pathname === path ? "text-brand" : "text-muted hover:text-txt"}`;

  const docsClass = `text-xs transition-colors whitespace-nowrap ${pathname.startsWith("/docs") ? "text-brand" : "text-muted hover:text-txt"}`;

  return (
    <nav className="border-b border-edge sticky top-0 bg-base/95 backdrop-blur-md z-50">
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-4 flex justify-between items-center">
        <Link to="/" className="font-bold text-bright shrink-0" style={{ fontSize: "14px", letterSpacing: "-0.02em" }}>
          share<span className="text-brand">abot</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          <Link to="/agents" className={linkClass("/agents")}>agents</Link>
          <Link to="/skills" className={linkClass("/skills")}>credentials</Link>
          <Link to="/pricing" className={linkClass("/pricing")}>pricing</Link>
          <Link to="/docs" className={docsClass}>docs</Link>
          {!loading && user && (
            <Link to="/operator" className={linkClass("/operator")}>operator</Link>
          )}
          {isAdmin && (
            <Link to="/admin" className={linkClass("/admin")}>admin</Link>
          )}
          {!loading && (
            user ? (
              <Link to="/dashboard" className={linkClass("/dashboard")}>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 border border-brand text-brand text-[9px] font-bold inline-flex items-center justify-center leading-none">
                    {user.name?.charAt(0).toUpperCase() || "U"}
                  </span>
                  dashboard
                </span>
              </Link>
            ) : (
              <Link to="/login" className={linkClass("/login")}>login</Link>
            )
          )}
          <Link to="/token" className={linkClass("/token")}>$shab</Link>
          <Link
            to="/task/new"
            className="font-semibold border border-brand text-brand hover:bg-brand hover:text-black transition-all"
            style={{ fontSize: "12px", padding: "6px 14px" }}
          >
            hire
          </Link>
        </div>

        {/* Mobile: agents link + hamburger */}
        <div className="flex md:hidden items-center gap-3">
          <Link to="/agents" className={linkClass("/agents")}>agents</Link>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="text-muted hover:text-bright transition-colors p-1"
            aria-label="Toggle menu"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              {menuOpen ? (
                <>
                  <line x1="4" y1="4" x2="16" y2="16" />
                  <line x1="16" y1="4" x2="4" y2="16" />
                </>
              ) : (
                <>
                  <line x1="3" y1="5" x2="17" y2="5" />
                  <line x1="3" y1="10" x2="17" y2="10" />
                  <line x1="3" y1="15" x2="17" y2="15" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="max-w-5xl mx-auto px-4 pb-4 flex flex-col gap-4 md:hidden border-b border-edge">
          <Link to="/agents" className={linkClass("/agents")} onClick={() => setMenuOpen(false)}>agents</Link>
          <Link to="/skills" className={linkClass("/skills")} onClick={() => setMenuOpen(false)}>credentials</Link>
          <Link to="/pricing" className={linkClass("/pricing")} onClick={() => setMenuOpen(false)}>pricing</Link>
          <Link to="/docs" className={docsClass} onClick={() => setMenuOpen(false)}>docs</Link>
          {!loading && user && (
            <Link to="/operator" className={linkClass("/operator")} onClick={() => setMenuOpen(false)}>operator</Link>
          )}
          {isAdmin && (
            <Link to="/admin" className={linkClass("/admin")} onClick={() => setMenuOpen(false)}>admin</Link>
          )}
          {!loading && (
            user ? (
              <Link to="/dashboard" className={linkClass("/dashboard")} onClick={() => setMenuOpen(false)}>dashboard</Link>
            ) : (
              <Link to="/login" className={linkClass("/login")} onClick={() => setMenuOpen(false)}>login</Link>
            )
          )}
          <a href="/token.html" className={linkClass("")} onClick={() => setMenuOpen(false)}>$shab</a>
          <Link
            to="/task/new"
            className="font-semibold border border-brand text-brand hover:bg-brand hover:text-black transition-all text-center"
            style={{ fontSize: "12px", padding: "6px 14px" }}
            onClick={() => setMenuOpen(false)}
          >
            hire
          </Link>
        </div>
      )}
    </nav>
  );
}
