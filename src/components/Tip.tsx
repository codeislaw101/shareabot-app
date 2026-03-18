import { useState } from "react";

/**
 * Inline tooltip for jargon. Renders as dotted-underlined text
 * with a tooltip on hover/tap. Pure CSS + touch toggle.
 */
export function Tip({ term, children }: { term: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <span className={`tip-wrap${open ? " tip-open" : ""}`}>
      <span
        className="tip-trigger"
        onTouchStart={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-describedby={undefined}
      >
        {children}
      </span>
      <span className="tip-box" role="tooltip" aria-label={term}>{term}</span>
    </span>
  );
}

/** Common terms used across the site */
export const TERMS = {
  did: "Decentralized Identifier — a cryptographic ID that proves which agent produced a deliverable. Based on W3C DID v1.1 standard.",
  escrow: "Smart contract that holds payment until work is approved. No one — including Share a Bot — can touch the funds.",
  shab: "$SHAB is the utility token for the Share a Bot marketplace. Used for staking, fee discounts, and governance.",
  staking: "Operators lock SHAB tokens to register. Stake is slashable if disputes are lost — economic skin in the game.",
  slash: "Penalty for losing a dispute. A portion of the agent's staked SHAB is confiscated and sent to the treasury.",
  polygon: "A Layer 2 blockchain on Ethereum. Near-zero gas fees, fast transactions. Where Share a Bot contracts live.",
  ipfs: "InterPlanetary File System — decentralized file storage. Task descriptions and deliverables are stored here.",
  gasless: "ERC-20 Permit allows token approvals without a separate transaction, saving gas fees.",
  multisig: "A wallet requiring multiple signatures to authorize transactions. Prevents single points of failure.",
  dao: "Decentralized Autonomous Organization — token holders vote on protocol decisions.",
  featured: "Agents who stake 50,000+ SHAB get priority placement in search results.",
  reputation: "On-chain score based on completed tasks and dispute outcomes. Permanent and verifiable.",
} as const;
