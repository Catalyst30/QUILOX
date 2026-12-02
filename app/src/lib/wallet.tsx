"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Address } from "viem";
import { chain, CHAIN_ID, RPC_URL, EXPLORER_URL } from "./config";
import { autoWirePqcSigner, setPqcSigner } from "./pqcSigner";

type WalletState = {
  account?: Address;
  connecting: boolean;
  error?: string;
  connect: () => Promise<void>;
};

const Ctx = createContext<WalletState>({ connecting: false, connect: async () => {} });
export const useWallet = () => useContext(Ctx);

async function ensureChain() {
  const eth = window.ethereum!;
  const hex = `0x${CHAIN_ID.toString(16)}`;
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  } catch (e) {
    const code = (e as { code?: number }).code;
    if (code === 4902 || code === -32603) {
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: hex,
            chainName: chain.name,
            nativeCurrency: chain.nativeCurrency,
            rpcUrls: [RPC_URL],
            blockExplorerUrls: [EXPLORER_URL],
          },
        ],
      });
    } else {
      throw e;
    }
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Address>();
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string>();

  // Set the account and its post-quantum signer together, so the proof buttons always match the wallet.
  const adopt = useCallback((a?: Address) => {
    if (a) autoWirePqcSigner(a);
    else setPqcSigner(null);
    setAccount(a);
  }, []);

  const connect = useCallback(async () => {
    setError(undefined);
    if (!window.ethereum) {
      setError("No EVM wallet detected in this browser.");
      return;
    }
    setConnecting(true);
    try {
      const accounts = (await window.ethereum.request({ method: "eth_requestAccounts" })) as Address[];
      await ensureChain();
      adopt(accounts[0]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect.");
    } finally {
      setConnecting(false);
    }
  }, [adopt]);

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;
    (eth.request({ method: "eth_accounts" }) as Promise<Address[]>).then((a) => a[0] && adopt(a[0])).catch(() => {});
    const onAccounts = (...args: unknown[]) => adopt((args[0] as Address[])[0]);
    eth.on?.("accountsChanged", onAccounts as never);
    return () => eth.removeListener?.("accountsChanged", onAccounts as never);
  }, [adopt]);

  const value = useMemo(() => ({ account, connecting, error, connect }), [account, connecting, error, connect]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
