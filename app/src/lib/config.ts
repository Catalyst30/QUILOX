import { defineChain, type Address } from "viem";

const num = (v: string | undefined, d: number) => (v ? Number(v) : d);
const addr = (v: string | undefined) => (v && v.startsWith("0x") ? (v as Address) : undefined);

export const CHAIN_ID = num(process.env.NEXT_PUBLIC_CHAIN_ID, 9800);
/** Cosmos chain id used in QoreChain message signing ("qorechain-msg-v1|<id>|"). Testnet: qorechain-diana. */
export const COSMOS_CHAIN_ID = process.env.NEXT_PUBLIC_COSMOS_CHAIN_ID ?? "qorechain-diana";
export const REST_URL = process.env.NEXT_PUBLIC_REST_URL ?? "https://api-testnet.qore.host";
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://evm-testnet.qore.host";
export const EXPLORER_URL = process.env.NEXT_PUBLIC_EXPLORER_URL ?? "https://explore.qore.network";
export const DEPLOY_BLOCK = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK ?? "0");
export const STORAGE_ENDPOINT = process.env.NEXT_PUBLIC_STORAGE_ENDPOINT ?? "";

export const chain = defineChain({
  id: CHAIN_ID,
  name: "QoreChain Diana",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: { default: { name: "QoreScan", url: EXPLORER_URL } },
  testnet: true,
});

export const ADDRESSES = {
  vault: addr(process.env.NEXT_PUBLIC_VAULT_ADDRESS),
  auction: addr(process.env.NEXT_PUBLIC_AUCTION_ADDRESS),
  fundraise: addr(process.env.NEXT_PUBLIC_FUNDRAISE_ADDRESS),
  registry: addr(process.env.NEXT_PUBLIC_REGISTRY_ADDRESS),
} as const;

export function need(a: Address | undefined, name: string): Address {
  if (!a) throw new Error(`${name} address is not configured. Set it in app/.env.local after deploying.`);
  return a;
}
