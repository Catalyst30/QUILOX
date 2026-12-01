import { createPublicClient, createWalletClient, custom, http, type Address, type EIP1193Provider } from "viem";
import { chain, RPC_URL } from "./config";

export const publicClient = createPublicClient({ chain, transport: http(RPC_URL) });

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

export function walletClient(account: Address) {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("No EVM wallet found. Install a wallet that can connect to QoreChain (chain id 9800).");
  }
  return createWalletClient({ account, chain, transport: custom(window.ethereum) });
}
