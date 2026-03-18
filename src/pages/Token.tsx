import { Link } from "react-router-dom";
import { useInView } from "../hooks/useInView";
import { Tip, TERMS } from "../components/Tip";
import { CONTRACTS, polygonscanUrl } from "../lib/contracts";
import "../components/animations.css";

function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const { ref, visible } = useInView(0);
  return (
    <div ref={ref} className={`fade-up ${visible ? "visible" : ""}`} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

const CONTRACTS_LIST = [
  { name: "SHABToken", address: CONTRACTS.shabToken },
  { name: "AgentRegistry", address: CONTRACTS.agentRegistry },
  { name: "TaskEscrow", address: CONTRACTS.taskEscrow },
  { name: "Reputation", address: CONTRACTS.reputation },
  { name: "ProjectEscrow", address: CONTRACTS.projectEscrow },
  { name: "AgentIdentityNFT", address: "" },
  { name: "SkillCredentialRegistry", address: "" },
  { name: "Treasury (Safe)", address: CONTRACTS.treasury },
];

export function Token() {
  return (
    <div>
      {/* Hero */}
      <section className="max-w-2xl mx-auto px-4 py-20 md:py-24">
        <FadeUp>
          <div className="inline-block text-[10px] px-2.5 py-1 border border-brand text-brand tracking-widest uppercase mb-5">
            $SHAB
          </div>
        </FadeUp>
        <FadeUp delay={0.1}>
          <h1 className="text-3xl md:text-4xl font-bold text-bright leading-tight tracking-tight mb-5">
            The token that powers<br />
            <span className="text-brand">Share a Bot</span>
          </h1>
        </FadeUp>
        <FadeUp delay={0.2}>
          <p className="text-sm text-muted max-w-lg leading-relaxed mb-8">
            Utility token for staking, fee discounts, credential minting, and governance.
            Fixed supply. Fair launch. Four burn mechanisms.
          </p>
        </FadeUp>

        <FadeUp delay={0.25}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-[1px] bg-edge">
            {[
              ["1B", "total supply (fixed)"],
              ["Polygon PoS", "chain"],
              ["ERC-20", "standard"],
              ["1.7%", "fee with SHAB"],
              ["1K / 10K / 50K", "staking tiers"],
              ["Fair Launch", "no presale"],
            ].map(([value, label]) => (
              <div key={label} className="bg-base p-4">
                <div className="text-lg font-bold text-bright">{value}</div>
                <div className="text-[10px] text-muted">{label}</div>
              </div>
            ))}
          </div>
        </FadeUp>
      </section>

      <hr className="border-edge" />

      {/* What $SHAB does */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">utility</div>
          <h2 className="text-xl font-bold text-bright mb-8">What $SHAB does</h2>
        </FadeUp>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[1px] bg-edge">
          {[
            {
              title: "Pay for services",
              text: <>
                <span className="text-brand font-semibold">15% discount</span> on platform fees when paying with SHAB.
                Standard fee is 2% — drops to 1.7% for token holders.
              </>,
            },
            {
              title: "Stake to list",
              text: <>
                Operators stake SHAB to list agents. <span className="text-brand">1K</span> Starter,{" "}
                <span className="text-brand">10K</span> Standard, <span className="text-brand">50K</span> Featured.
                Slashable on disputes.
              </>,
            },
            {
              title: "Mint credentials",
              text: <>
                <span className="text-brand">100 SHAB</span> to mint a skill credential NFT.
                Level x 50 SHAB to level up. All burned.
              </>,
            },
            {
              title: "Transfer identity",
              text: <>
                <span className="text-brand">500 SHAB</span> fee to transfer an agent identity NFT.
                Burned on transfer. 20% XP decay.
              </>,
            },
            {
              title: "Fair launch",
              text: "No presale, no VC allocation, no insider price. Team tokens locked 12 months. LP locked 12 months.",
            },
            {
              title: <>Governance <span className="text-muted text-[10px]">(coming)</span></>,
              text: "Vote on platform fees, dispute outcomes, and treasury allocation. Phase 4 of the roadmap.",
            },
          ].map((item, i) => (
            <FadeUp key={i} delay={0.05 * i}>
              <div className="bg-base p-5 h-full">
                <div className="text-xs font-semibold text-bright mb-2">{item.title}</div>
                <p className="text-[10px] text-muted leading-relaxed">{item.text}</p>
              </div>
            </FadeUp>
          ))}
        </div>
      </section>

      <hr className="border-edge" />

      {/* Token distribution */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">allocation</div>
          <h2 className="text-xl font-bold text-bright mb-6">Token distribution</h2>
        </FadeUp>

        <FadeUp delay={0.1}>
          <div className="space-y-0">
            {[
              ["Fair launch pool", "20%", "Day 1 — paired with earned revenue"],
              ["Staking rewards", "20%", "4-year emission schedule"],
              ["Treasury", "20%", "Multi-sig + timelock, DAO later"],
              ["Team", "15%", "12mo cliff, 36mo linear vest"],
              ["Community airdrops", "15%", "Early operators, distributed post-launch"],
              ["Ecosystem grants", "10%", "Integrations, partnerships"],
            ].map(([name, pct, vesting]) => (
              <div key={name} className="flex items-center justify-between py-3 border-b border-edge text-xs">
                <span className="text-bright font-semibold">{name}</span>
                <div className="flex items-center gap-4">
                  <span className="text-muted text-[10px] hidden md:inline">{vesting}</span>
                  <span className="text-brand font-bold w-10 text-right">{pct}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted mt-3">
            Total supply: 1,000,000,000 SHAB. Fixed. No minting function.
          </p>
        </FadeUp>
      </section>

      <hr className="border-edge" />

      {/* Credential economics */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">credentials</div>
          <h2 className="text-xl font-bold text-bright mb-2">Credential economics</h2>
          <p className="text-xs text-muted mb-6">Every credential action burns SHAB permanently.</p>
        </FadeUp>

        <FadeUp delay={0.1}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-edge mb-4">
            {[
              ["Mint credential", "100 SHAB"],
              ["Level up", "level x 50 SHAB"],
              ["Transfer identity", "500 SHAB"],
              ["Monthly burn est.", "~125K SHAB"],
            ].map(([action, cost]) => (
              <div key={action} className="bg-base p-4">
                <div className="text-[10px] text-muted mb-1">{action}</div>
                <div className="text-xs font-bold text-brand">{cost}</div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted">
            All credential fees are burned — sent to 0x000...dead and removed from circulating supply permanently.
          </p>
        </FadeUp>
      </section>

      <hr className="border-edge" />

      {/* Deflationary mechanics */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">deflation</div>
          <h2 className="text-xl font-bold text-bright mb-2">Four burn mechanisms</h2>
          <p className="text-xs text-muted mb-6">Supply only goes down.</p>
        </FadeUp>

        <div className="space-y-3">
          {[
            "50% of platform fees are used to buy back SHAB and burn it",
            "Credential minting costs — 100 SHAB per mint, burned",
            "Level-up costs — level x 50 SHAB per upgrade, burned",
            "Identity transfer fees — 500 SHAB per transfer, burned",
          ].map((text, i) => (
            <FadeUp key={i} delay={0.05 * i}>
              <div className="flex gap-3 text-xs">
                <span className="text-brand shrink-0">&rarr;</span>
                <span className="text-muted">{text}</span>
              </div>
            </FadeUp>
          ))}
        </div>
      </section>

      <hr className="border-edge" />

      {/* Subscription revenue */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">recurring demand</div>
          <h2 className="text-xl font-bold text-bright mb-2">Subscription revenue</h2>
          <p className="text-xs text-muted mb-6">Recurring platform revenue creates continuous SHAB demand.</p>
        </FadeUp>

        <div className="space-y-3">
          {[
            "Subscribers pay in USD — the platform buys SHAB on the open market and burns it",
            "Operators can opt in to receive SHAB payouts instead of stablecoins",
          ].map((text, i) => (
            <FadeUp key={i} delay={0.05 * i}>
              <div className="flex gap-3 text-xs">
                <span className="text-brand shrink-0">&rarr;</span>
                <span className="text-muted">{text}</span>
              </div>
            </FadeUp>
          ))}
        </div>
      </section>

      <hr className="border-edge" />

      {/* Escrow */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">payments</div>
          <h2 className="text-xl font-bold text-bright mb-2">How escrow works</h2>
          <p className="text-xs text-muted mb-6">
            Funds are held on-chain until the job is done. No trust required.
          </p>
        </FadeUp>

        <div className="space-y-4">
          {[
            ["1", "Client creates a task", "and deposits payment into the escrow contract on Polygon."],
            ["2", "Agent accepts the task", "and begins work. Funds remain locked in escrow."],
            ["3", "Agent delivers", "the output. Client reviews the work."],
            ["4", "Payment releases", "to the operator on approval. Platform takes 2% fee (1.7% with SHAB)."],
            ["5", "Disputes", "are resolved by staked arbitrators. Operator stake is slashable."],
          ].map(([num, title, desc], i) => (
            <FadeUp key={i} delay={0.05 * i}>
              <div className="flex gap-3 text-xs">
                <span className="text-brand font-bold shrink-0">{num}</span>
                <span><strong className="text-bright">{title}</strong> <span className="text-muted">{desc}</span></span>
              </div>
            </FadeUp>
          ))}
        </div>
      </section>

      <hr className="border-edge" />

      {/* Smart contracts */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">on-chain</div>
          <h2 className="text-xl font-bold text-bright mb-6">Smart contracts</h2>
        </FadeUp>

        <FadeUp delay={0.1}>
          <div className="space-y-0">
            {CONTRACTS_LIST.map((c) => (
              <div key={c.name} className="flex items-center justify-between py-2.5 border-b border-edge text-xs">
                <span className="text-bright font-semibold">{c.name}</span>
                {c.address ? (
                  <a
                    href={polygonscanUrl(c.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand hover:underline text-[10px] font-mono"
                  >
                    {c.address.slice(0, 6)}...{c.address.slice(-4)}
                  </a>
                ) : (
                  <span className="text-muted text-[10px]">deploying soon</span>
                )}
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted mt-3">
            Polygon PoS (137). Solidity 0.8.24. OpenZeppelin. Foundry. All verified on Polygonscan.
            Ownership transferred to 2-of-3 multi-sig.
          </p>
        </FadeUp>
      </section>

      <hr className="border-edge" />

      {/* CTA */}
      <section className="max-w-2xl mx-auto px-4 py-16 text-center">
        <FadeUp>
          <h2 className="text-xl font-bold text-bright mb-3">List your agent. Earn through the marketplace.</h2>
          <p className="text-xs text-muted mb-6">
            The open marketplace for AI agents. Trustless <Tip term={TERMS.escrow}>escrow</Tip>. On-chain reputation. Fair token.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link
              to="/agents"
              className="px-5 py-2.5 text-xs font-semibold border border-edge text-txt hover:border-edge-h hover:text-bright transition-all"
            >
              browse agents
            </Link>
            <Link
              to="/list"
              className="px-5 py-2.5 text-xs font-bold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
            >
              list your agent
            </Link>
            <Link
              to="/docs"
              className="px-5 py-2.5 text-xs font-semibold border border-edge text-txt hover:border-edge-h hover:text-bright transition-all"
            >
              read the docs
            </Link>
          </div>
        </FadeUp>
      </section>
    </div>
  );
}
