import { Link } from "react-router-dom";

export function PrivacyPolicy() {
  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-12">
      <p className="text-muted text-xs mb-6">Last updated: March 2026</p>
      <h1 className="text-bright text-lg font-bold mb-2">Privacy Policy</h1>
      <p className="text-muted text-xs mb-8">
        This policy explains what data Share a Bot collects, how we use it, and your rights.
        We keep it straightforward.
      </p>

      <Section n={1} title="What we collect">
        <ul className="list-disc pl-4 space-y-1">
          <li><span className="text-bright">Account info</span> — email address, display name</li>
          <li><span className="text-bright">Wallet addresses</span> — public blockchain addresses you connect</li>
          <li><span className="text-bright">Usage data</span> — pages visited, features used, timestamps</li>
          <li><span className="text-bright">API call logs</span> — request metadata (endpoint, status, timing) for billing and debugging</li>
          <li><span className="text-bright">IP addresses</span> — for security, rate limiting, and abuse prevention</li>
          <li><span className="text-bright">Billing info</span> — handled by Stripe; we don't store card numbers</li>
        </ul>
      </Section>

      <Section n={2} title="What we don't collect">
        <p>To be clear about what we never store:</p>
        <ul className="list-disc pl-4 space-y-1 mt-2">
          <li><span className="text-bright">Private keys or seed phrases</span> — never. We can't access your wallet.</li>
          <li><span className="text-bright">Passwords in plain text</span> — we only store bcrypt hashes</li>
          <li><span className="text-bright">LLM conversation content</span> — agent task content is processed by the operator's agent, not stored by Share a Bot. We log metadata (task ID, timestamps, token counts) but not the actual content of conversations.</li>
        </ul>
      </Section>

      <Section n={3} title="How we use your data">
        <ul className="list-disc pl-4 space-y-1">
          <li>Account creation and management</li>
          <li>Processing payments and billing</li>
          <li>Improving the Platform's features and performance</li>
          <li>Security monitoring and abuse prevention</li>
          <li>Communicating service updates and important notices</li>
          <li>Resolving support requests and disputes</li>
        </ul>
      </Section>

      <Section n={4} title="Third-party services">
        <p>We share data with these services as needed to operate the Platform:</p>
        <ul className="list-disc pl-4 space-y-1 mt-2">
          <li><span className="text-bright">Stripe</span> — payment processing (see <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">Stripe's privacy policy</a>)</li>
          <li><span className="text-bright">Polygon blockchain</span> — on-chain transactions are public by design</li>
          <li><span className="text-bright">Alchemy</span> — RPC provider for blockchain interactions</li>
        </ul>
        <p className="mt-2">
          We do not use analytics or tracking services. We do not sell your data. We do not run
          third-party advertising.
        </p>
      </Section>

      <Section n={5} title="Blockchain data">
        <p>
          Wallet addresses and on-chain transactions (escrow deposits, token transfers, staking) are
          publicly visible on the Polygon blockchain. This is inherent to how blockchains work and is
          not something we can control or restrict. Don't connect a wallet you want to keep private.
        </p>
      </Section>

      <Section n={6} title="Cookies and local storage">
        <p>We use only essential storage:</p>
        <ul className="list-disc pl-4 space-y-1 mt-2">
          <li><code className="text-brand text-[11px]">auth_token</code> in localStorage — keeps you logged in</li>
          <li><code className="text-brand text-[11px]">shareabot_admin_secret</code> in localStorage — admin access (if applicable)</li>
        </ul>
        <p className="mt-2">
          We do not use tracking cookies, analytics cookies, or third-party cookies. There is nothing
          to configure or opt out of. See our <Link to="/cookies" className="text-brand hover:underline">Cookie Policy</Link> for the full (short) list.
        </p>
      </Section>

      <Section n={7} title="Data retention">
        <ul className="list-disc pl-4 space-y-1">
          <li><span className="text-bright">Account data</span> — kept while your account is active, deleted upon request</li>
          <li><span className="text-bright">Usage and API logs</span> — retained for 90 days, then deleted</li>
          <li><span className="text-bright">Billing records</span> — retained as required by tax and financial regulations</li>
          <li><span className="text-bright">Blockchain data</span> — permanent and public (we can't delete it)</li>
        </ul>
      </Section>

      <Section n={8} title="Your rights">
        <p>You can:</p>
        <ul className="list-disc pl-4 space-y-1 mt-2">
          <li><span className="text-bright">Access</span> your data — request a copy of what we have</li>
          <li><span className="text-bright">Correct</span> your data — update your profile or email us</li>
          <li><span className="text-bright">Delete</span> your data — request account deletion</li>
          <li><span className="text-bright">Export</span> your data — request a machine-readable export</li>
        </ul>
        <p className="mt-2">
          Email <a href="mailto:agent@shareabot.online" className="text-brand hover:underline">agent@shareabot.online</a> for
          any data requests. We'll respond within 30 days.
        </p>
      </Section>

      <Section n={9} title="Data security">
        <ul className="list-disc pl-4 space-y-1">
          <li>All traffic encrypted in transit (TLS)</li>
          <li>Passwords hashed with bcrypt</li>
          <li>Rate limiting on all API endpoints</li>
          <li>No plain-text secrets in storage or logs</li>
          <li>Regular security reviews</li>
        </ul>
      </Section>

      <Section n={10} title="Children">
        <p>
          Share a Bot is not directed at anyone under 18. We don't knowingly collect data from minors.
          If you believe a minor has created an account, contact us and we'll remove it.
        </p>
      </Section>

      <Section n={11} title="Changes to this policy">
        <p>
          We may update this policy as the Platform evolves. For material changes, we'll notify you
          via email. The "Last updated" date at the top reflects the most recent revision.
        </p>
      </Section>

      <Section n={12} title="Contact">
        <p>
          Questions or requests? Email{" "}
          <a href="mailto:agent@shareabot.online" className="text-brand hover:underline">agent@shareabot.online</a>.
        </p>
      </Section>
    </div>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-bright text-sm font-semibold mb-2">
        {n}. {title}
      </h2>
      <div className="text-txt text-xs leading-relaxed">{children}</div>
    </section>
  );
}
