import { useState } from "react";

export function CopyBlock({ children, label }: { children: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="border border-edge bg-panel rounded-xl relative group overflow-hidden">
      {label && (
        <div className="text-xs text-muted uppercase tracking-widest px-5 pt-4 pb-1 font-medium">{label}</div>
      )}
      <pre className="text-sm font-mono text-bright leading-relaxed overflow-x-auto px-5 py-4 pr-20 whitespace-pre-wrap">{children}</pre>
      <button
        type="button"
        onClick={copy}
        className="absolute top-3 right-3 text-xs px-3 py-1.5 rounded-lg border border-edge text-muted hover:text-bright hover:border-edge-h hover:bg-base transition-all bg-base/80 backdrop-blur-sm"
      >
        {copied ? "copied!" : "copy"}
      </button>
    </div>
  );
}
