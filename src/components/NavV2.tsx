import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { getStoredTheme, setTheme, applyTheme, type Theme } from "../lib/theme";

export function NavV2() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, loading } = useAuth();
  const [currentTheme, setCurrentTheme] = useState<Theme>(getStoredTheme());
  const isDark = currentTheme === "dark" || (currentTheme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  function toggleTheme() {
    const next: Theme = isDark ? "light" : "dark";
    setTheme(next);
    setCurrentTheme(next);
  }

  useEffect(() => { applyTheme(currentTheme); }, []);
  useEffect(() => { setMenuOpen(false); }, [pathname]);

  const linkClass = (path: string) =>
    `text-sm transition-colors ${
      pathname === path || pathname.startsWith(path + "/")
        ? "text-brand font-medium"
        : "text-muted hover:text-bright"
    }`;

  return (
    <nav className="sticky top-0 bg-base/90 backdrop-blur-xl z-50 border-b border-edge/60 shadow-sm">
      <div className="max-w-4xl mx-auto px-6 py-3.5 flex justify-between items-center">
        <Link to="/">
          <img src={isDark ? "/logo-dark.png" : "/logo-light.png"} alt="shareabot" className="h-10" />
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-6">
          <Link to="/directory" className={linkClass("/directory")}>Directory</Link>
          <Link to="/use-cases" className={linkClass("/use-cases")}>Use Cases</Link>
          <Link to="/agencies" className={linkClass("/agencies")}>Agencies</Link>
          <Link to="/blog" className={linkClass("/blog")}>Blog</Link>
          <Link to="/docs" className={linkClass("/docs")}>Docs</Link>

          <div className="w-px h-4 bg-edge" />

          {!loading && (
            user ? (
              <Link to="/dashboard" className={linkClass("/dashboard")}>
                <span className="inline-flex items-center gap-2">
                  <span className="w-6 h-6 bg-brand-light text-brand text-xs font-semibold rounded-full flex items-center justify-center">
                    {user.name?.charAt(0).toUpperCase() || "U"}
                  </span>
                  <span className="text-sm">{user.name || "Dashboard"}</span>
                </span>
              </Link>
            ) : (
              <Link to="/login" className={linkClass("/login")}>Log in</Link>
            )
          )}

          <Link
            to="/directory/register"
            className="px-5 py-2.5 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-dim transition-all shadow-sm hover:shadow-md"
          >
            List Agent
          </Link>

          <button type="button" onClick={toggleTheme} className="text-muted hover:text-bright transition-colors p-1" title={isDark ? "Light mode" : "Dark mode"} aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}>
            {isDark ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            )}
          </button>
        </div>

        {/* Mobile */}
        <div className="flex md:hidden items-center gap-3">
          <Link to="/directory/register" className="px-3 py-1.5 text-xs font-semibold bg-brand text-white rounded-lg">
            List Agent
          </Link>
          <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="text-muted hover:text-bright p-1" aria-label="Menu">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5">
              {menuOpen ? (
                <><line x1="5" y1="5" x2="17" y2="17" /><line x1="17" y1="5" x2="5" y2="17" /></>
              ) : (
                <><line x1="3" y1="6" x2="19" y2="6" /><line x1="3" y1="11" x2="19" y2="11" /><line x1="3" y1="16" x2="19" y2="16" /></>
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-edge bg-base px-6 py-4 space-y-3">
          {[
            { to: "/directory", label: "Directory" },
            { to: "/use-cases", label: "Use Cases" },
            { to: "/agencies", label: "Agencies" },
            { to: "/blog", label: "Blog" },
            { to: "/docs", label: "Docs" },
          ].map((item) => (
            <Link key={item.to} to={item.to} className="block text-sm text-muted hover:text-bright py-1" onClick={() => setMenuOpen(false)}>
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-edge flex items-center gap-4">
            {!loading && (
              user ? (
                <Link to="/dashboard" className="text-sm text-muted" onClick={() => setMenuOpen(false)}>{user.name || "Dashboard"}</Link>
              ) : (
                <Link to="/login" className="text-sm text-muted" onClick={() => setMenuOpen(false)}>Log in</Link>
              )
            )}
            <button type="button" onClick={toggleTheme} className="text-muted hover:text-bright p-1 ml-auto" title={isDark ? "Light mode" : "Dark mode"} aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}>
              {isDark ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
              )}
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
