import { createPublicClient, createWalletClient, custom, http, type Address, type EIP1193Provider } from "viem";
import { chain, RPC_URL } from "./config";
import { getActiveQorex } from "./qorex";

export const publicClient = createPublicClient({ chain, transport: http(RPC_URL) });

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

export function walletClient(account: Address) {
  const provider = getActiveQorex();
  if (typeof window === "undefined" || !provider) {
    throw new Error("QoreX wallet not found. Install QoreX and connect it to QoreChain (chain id 9800).");
  }
  return createWalletClient({ account, chain, transport: custom(provider) });
}
