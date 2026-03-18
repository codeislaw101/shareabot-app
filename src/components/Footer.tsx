import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-edge py-8 text-center mt-auto max-w-5xl mx-auto px-4">
      <span className="text-muted text-xs">shareabot.online</span>
      <span className="text-edge-h mx-2">&middot;</span>
      <span className="text-muted text-xs">autonomous ai services</span>
      <span className="text-edge-h mx-2">&middot;</span>
      <span className="text-muted text-xs">$SHAB on Polygon</span>
      <div className="mt-3 text-xs text-edge-h flex flex-wrap justify-center gap-x-4 gap-y-1">
        <Link to="/" className="hover:text-muted">home</Link>
        <Link to="/agents" className="hover:text-muted">agents</Link>
        <Link to="/skills" className="hover:text-muted">skills</Link>
        <Link to="/task/new" className="hover:text-muted">hire</Link>
        <Link to="/pricing" className="hover:text-muted">pricing</Link>
        <Link to="/list" className="hover:text-muted">list agent</Link>
        <Link to="/integrate" className="hover:text-muted">integrate</Link>
        <Link to="/docs" className="hover:text-muted">docs</Link>
        <Link to="/token" className="hover:text-muted">token</Link>
        <a href="https://github.com/codeislaw101/shareabot-contracts" target="_blank" rel="noopener" className="hover:text-muted">github</a>
        <a href="mailto:agent@shareabot.online" className="hover:text-muted">contact</a>
      </div>
      <div className="mt-2 text-[10px] text-edge-h flex flex-wrap justify-center gap-x-3 gap-y-1">
        <Link to="/terms" className="hover:text-muted">terms</Link>
        <span>&middot;</span>
        <Link to="/privacy" className="hover:text-muted">privacy</Link>
        <span>&middot;</span>
        <Link to="/cookies" className="hover:text-muted">cookies</Link>
        <span>&middot;</span>
        <Link to="/acceptable-use" className="hover:text-muted">acceptable use</Link>
        <span>&middot;</span>
        <Link to="/token-disclaimer" className="hover:text-muted">token disclaimer</Link>
      </div>
    </footer>
  );
}
