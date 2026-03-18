import { useWeb3 } from "../lib/web3";
import { CHAIN_ID } from "../lib/contracts";

interface WalletButtonProps {
  connectLabel?: string;
}

export function WalletButton({ connectLabel = "connect wallet" }: WalletButtonProps) {
  const { address, chainId, isConnected, connect, disconnect, switchToPolygon, hasWallet } = useWeb3();

  if (!hasWallet) {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block px-3 py-1.5 text-xs border border-edge text-muted hover:text-bright hover:border-edge-h transition-all font-mono"
      >
        install wallet
      </a>
    );
  }

  if (!isConnected) {
    return (
      <button
        type="button"
        onClick={connect}
        className="px-3 py-1.5 text-xs border border-edge text-brand hover:border-brand transition-all font-mono"
      >
        {connectLabel}
      </button>
    );
  }

  if (chainId !== CHAIN_ID) {
    return (
      <button
        type="button"
        onClick={switchToPolygon}
        className="px-3 py-1.5 text-xs border border-warn text-warn hover:bg-warn hover:text-black transition-all font-mono"
      >
        switch to Polygon
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={disconnect}
      className="px-3 py-1.5 text-xs border border-edge text-bright hover:border-edge-h transition-all font-mono"
      title="Disconnect wallet"
    >
      {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "connected"}
    </button>
  );
}
