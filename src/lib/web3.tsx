import { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { WagmiProvider, createConfig, http } from "wagmi";
import { polygon } from "wagmi/chains";
import { injected } from "wagmi/connectors";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const config = createConfig({
  chains: [polygon],
  connectors: [injected()],
  transports: {
    [polygon.id]: http("https://polygon-rpc.com"),
  },
});

const queryClient = new QueryClient();

const POLYGON_CHAIN_ID = 137;
const STORAGE_KEY = "shareabot_last_wallet";

interface Web3ContextType {
  address: string | null;
  chainId: number | null;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToPolygon: () => Promise<void>;
  error: string | null;
  hasWallet: boolean;
}

const Web3Context = createContext<Web3ContextType>({
  address: null,
  chainId: null,
  isConnected: false,
  connect: async () => {},
  disconnect: () => {},
  switchToPolygon: async () => {},
  error: null,
  hasWallet: false,
});

function getEthereum(): any | null {
  if (typeof window !== "undefined" && (window as any).ethereum) {
    return (window as any).ethereum;
  }
  return null;
}

function Web3Bridge({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasWallet, setHasWallet] = useState(false);

  const isConnected = address !== null;

  // Check for wallet on mount and try to reconnect
  useEffect(() => {
    const eth = getEthereum();
    if (!eth) return;
    setHasWallet(true);

    // Check if already connected
    eth.request({ method: "eth_accounts" }).then((accounts: string[]) => {
      if (accounts.length > 0) {
        setAddress(accounts[0]);
        localStorage.setItem(STORAGE_KEY, accounts[0]);
      }
    }).catch(() => {});

    // Get current chain
    eth.request({ method: "eth_chainId" }).then((id: string) => {
      setChainId(parseInt(id, 16));
    }).catch(() => {});

    // Listen for account changes
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        setAddress(null);
        localStorage.removeItem(STORAGE_KEY);
      } else {
        setAddress(accounts[0]);
        localStorage.setItem(STORAGE_KEY, accounts[0]);
      }
    };

    const handleChainChanged = (id: string) => {
      setChainId(parseInt(id, 16));
    };

    eth.on("accountsChanged", handleAccountsChanged);
    eth.on("chainChanged", handleChainChanged);

    return () => {
      eth.removeListener("accountsChanged", handleAccountsChanged);
      eth.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    const eth = getEthereum();
    if (!eth) {
      setError("No wallet detected. Install MetaMask or another browser wallet.");
      return;
    }
    try {
      const accounts: string[] = await eth.request({ method: "eth_requestAccounts" });
      if (accounts.length > 0) {
        setAddress(accounts[0]);
        localStorage.setItem(STORAGE_KEY, accounts[0]);
      }
      const id: string = await eth.request({ method: "eth_chainId" });
      setChainId(parseInt(id, 16));
    } catch (err: any) {
      if (err.code === 4001) {
        setError("Connection rejected.");
      } else {
        setError(err.message || "Failed to connect wallet.");
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const switchToPolygon = useCallback(async () => {
    setError(null);
    const eth = getEthereum();
    if (!eth) return;
    const hexChainId = "0x" + POLYGON_CHAIN_ID.toString(16);
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: hexChainId }],
      });
    } catch (err: any) {
      // Chain not added — try to add it
      if (err.code === 4902) {
        try {
          await eth.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: hexChainId,
                chainName: "Polygon PoS",
                nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
                rpcUrls: ["https://polygon-rpc.com"],
                blockExplorerUrls: ["https://polygonscan.com"],
              },
            ],
          });
        } catch (addErr: any) {
          setError(addErr.message || "Failed to add Polygon network.");
        }
      } else if (err.code === 4001) {
        setError("Network switch rejected.");
      } else {
        setError(err.message || "Failed to switch network.");
      }
    }
  }, []);

  return (
    <Web3Context.Provider
      value={{ address, chainId, isConnected, connect, disconnect, switchToPolygon, error, hasWallet }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function Web3Provider({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <Web3Bridge>{children}</Web3Bridge>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export function useWeb3(): Web3ContextType {
  return useContext(Web3Context);
}
