import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem("cookie_consent");
    if (!dismissed) {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    localStorage.setItem("cookie_consent", "true");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-edge bg-panel/95 backdrop-blur-md px-4 py-3">
      <div className="max-w-2xl mx-auto flex items-center justify-between gap-4 flex-wrap">
        <p className="text-muted text-[11px]">
          We use only essential cookies (login session). No tracking. No analytics.
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/cookies"
            className="text-[11px] text-muted hover:text-txt transition-colors"
          >
            learn more
          </Link>
          <button
            onClick={dismiss}
            className="text-[11px] text-bright border border-edge hover:border-edge-h px-3 py-1 transition-colors"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
