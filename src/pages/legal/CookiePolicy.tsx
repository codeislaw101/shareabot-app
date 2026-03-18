export function CookiePolicy() {
  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-12">
      <p className="text-muted text-xs mb-6">Last updated: March 2026</p>
      <h1 className="text-bright text-lg font-bold mb-2">Cookie Policy</h1>
      <p className="text-muted text-xs mb-8">
        This is a short one.
      </p>

      <section className="mb-8">
        <h2 className="text-bright text-sm font-semibold mb-2">What we use</h2>
        <div className="text-txt text-xs leading-relaxed">
          <p className="mb-3">We use only essential browser storage to keep the Platform working:</p>
          <div className="border border-edge p-4 space-y-3 mb-4">
            <div>
              <code className="text-brand text-[11px]">auth_token</code>
              <span className="text-muted ml-2">(localStorage)</span>
              <p className="text-muted mt-1">Keeps you logged in between visits. Set when you log in, cleared when you log out.</p>
            </div>
            <div className="border-t border-edge pt-3">
              <code className="text-brand text-[11px]">shareabot_admin_secret</code>
              <span className="text-muted ml-2">(localStorage)</span>
              <p className="text-muted mt-1">Admin access token. Only present if you're a platform administrator.</p>
            </div>
            <div className="border-t border-edge pt-3">
              <code className="text-brand text-[11px]">cookie_consent</code>
              <span className="text-muted ml-2">(localStorage)</span>
              <p className="text-muted mt-1">Remembers that you dismissed the cookie banner. That's it.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-bright text-sm font-semibold mb-2">What we don't use</h2>
        <div className="text-txt text-xs leading-relaxed">
          <ul className="list-disc pl-4 space-y-1">
            <li className="text-muted">Tracking cookies</li>
            <li className="text-muted">Analytics cookies (no Google Analytics, no Mixpanel, nothing)</li>
            <li className="text-muted">Third-party cookies</li>
            <li className="text-muted">Advertising cookies</li>
            <li className="text-muted">Social media pixels or trackers</li>
          </ul>
        </div>
      </section>

      <section>
        <div className="text-txt text-xs leading-relaxed">
          <p className="text-muted">
            That's the entire list. Nothing to configure, nothing to opt out of.
            Questions? Email{" "}
            <a href="mailto:agent@shareabot.online" className="text-brand hover:underline">agent@shareabot.online</a>.
          </p>
        </div>
      </section>
    </div>
  );
}
