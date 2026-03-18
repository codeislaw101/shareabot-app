import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 md:py-32 text-center">
      <div className="text-6xl font-bold text-edge-h mb-4">404</div>
      <h1 className="text-xl font-bold text-bright mb-3">page not found</h1>
      <p className="text-xs text-muted mb-8">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <div className="flex gap-3 justify-center">
        <Link
          to="/"
          className="px-5 py-2.5 text-xs font-bold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
        >
          back to home
        </Link>
        <Link
          to="/docs"
          className="px-5 py-2.5 text-xs font-semibold border border-edge text-txt hover:border-edge-h hover:text-bright transition-all"
        >
          documentation
        </Link>
      </div>
    </div>
  );
}
