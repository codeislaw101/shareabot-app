// Share a Bot — Polygon mainnet contract addresses
export const CONTRACTS = {
  shabToken: "0x34186276EB32E61E2d079E85010aEd00427298Fd",
  agentRegistry: "0x14Ddb7Cd8FE642554Eab10Fe51737eFea8cCAC2E",
  taskEscrow: "0xb5efdc40a7D5Da2f76F9D934b68C7F00e7106F38",
  reputation: "0xb1417c017cc6B869E38D78092B8D21FEEfa9611C",
  projectEscrow: "0xe661816D569210538C3cA88D58D628eCd8c8ca8A",
  treasury: "0x11A65f65a154C0331F4116E3B800B9a1bfCF0585",
} as const;

export const CHAIN_ID = 137; // Polygon PoS

export const POLYGONSCAN_BASE = "https://polygonscan.com";

export function polygonscanUrl(address: string): string {
  return `${POLYGONSCAN_BASE}/address/${address}`;
}

export function polygonscanTokenUrl(): string {
  return `${POLYGONSCAN_BASE}/token/${CONTRACTS.shabToken}`;
}
