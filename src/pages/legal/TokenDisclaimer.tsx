export function TokenDisclaimer() {
  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-12">
      <p className="text-muted text-xs mb-6">Last updated: March 2026</p>
      <h1 className="text-bright text-lg font-bold mb-2">$SHAB Token Disclaimer</h1>
      <p className="text-muted text-xs mb-8">
        Read this before buying, holding, or using $SHAB tokens.
      </p>

      <Section n={1} title="$SHAB is a utility token">
        <p>
          The $SHAB token exists to provide utility within the Share a Bot platform. Its functions include:
        </p>
        <ul className="list-disc pl-4 space-y-1 mt-2">
          <li>Staking as an operator quality guarantee</li>
          <li>Fee discounts on platform transactions</li>
          <li>Governance voting on platform proposals</li>
        </ul>
        <p className="mt-2">
          $SHAB is designed for use on the Platform. It is not designed as an investment vehicle.
        </p>
      </Section>

      <Section n={2} title="Not an investment">
        <p>
          $SHAB is <span className="text-bright">not</span> an investment, <span className="text-bright">not</span> a security,
          and <span className="text-bright">not</span> a financial instrument. There is no promise, guarantee, or expectation
          of profit. We make no representations about the future value of $SHAB. Do not purchase $SHAB
          expecting it to increase in value.
        </p>
      </Section>

      <Section n={3} title="Price and value">
        <p>
          The price of $SHAB, if any, is determined entirely by market forces on decentralized exchanges.
          Share a Bot does not control, set, or guarantee the token's market price. The value of $SHAB
          can go to zero. Past performance is not indicative of future results.
        </p>
      </Section>

      <Section n={4} title="Smart contract risks">
        <p>$SHAB is deployed as a smart contract on Polygon. Risks include:</p>
        <ul className="list-disc pl-4 space-y-1 mt-2">
          <li>Smart contract bugs or vulnerabilities, despite auditing efforts</li>
          <li>Exploits by malicious actors</li>
          <li>Blockchain network failures, congestion, or forks</li>
          <li>Loss of funds if you lose access to your wallet</li>
          <li>Irreversibility of blockchain transactions</li>
        </ul>
      </Section>

      <Section n={5} title="Regulatory uncertainty">
        <p>
          Cryptocurrency and token regulations are evolving rapidly across jurisdictions. Laws may change
          in ways that affect $SHAB's legality, utility, or transferability. You are responsible for
          understanding and complying with the laws in your jurisdiction.
        </p>
      </Section>

      <Section n={6} title="Do your own research">
        <p>
          Before acquiring $SHAB, you should independently evaluate whether it is appropriate for you.
          Consider your financial situation, risk tolerance, and familiarity with blockchain technology.
          Nothing on the Share a Bot platform constitutes financial, legal, or tax advice.
        </p>
      </Section>

      <Section n={7} title="Only use what you can afford to lose">
        <p>
          Do not purchase or acquire more $SHAB tokens than you can afford to lose entirely. The value
          of $SHAB may fluctuate significantly or drop to zero. You should treat any funds used to
          acquire $SHAB as funds you are prepared to lose.
        </p>
      </Section>

      <Section n={8} title="Restricted jurisdictions">
        <p>
          $SHAB is not available to persons or entities in the following jurisdictions (this list may be
          updated as regulations change):
        </p>
        <ul className="list-disc pl-4 space-y-1 mt-2 text-muted">
          <li>Cuba</li>
          <li>Iran</li>
          <li>North Korea</li>
          <li>Syria</li>
          <li>Crimea, Donetsk, and Luhansk regions</li>
          <li>Any other jurisdiction subject to comprehensive US, EU, or UN sanctions</li>
        </ul>
      </Section>

      <Section n={9} title="Contact">
        <p>
          Questions about $SHAB? Email{" "}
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
