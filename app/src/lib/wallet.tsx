"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Address } from "viem";
import { chain, CHAIN_ID, RPC_URL, EXPLORER_URL } from "./config";
import { autoWirePqcSigner, setPqcSigner } from "./pqcSigner";
import { findQorex, getSeenWallets, QOREX_INSTALL_URL } from "./qorex";
import type { EIP1193Provider } from "viem";

type WalletState = {
  account?: Address;
  connecting: boolean;
  error?: string;
  connect: () => Promise<void>;
};

const Ctx = createContext<WalletState>({ connecting: false, connect: async () => {} });
export const useWallet = () => useContext(Ctx);

async function ensureChain(eth: EIP1193Provider) {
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
    setConnecting(true);
    try {
      const eth = await findQorex();
      if (!eth) {
        // QoreX is the only wallet Quilox accepts: send the person to get it.
        const seen = getSeenWallets();
        setError(
          `QoreX wallet not found in this browser. Install QoreX, enable it for this site, then reload and try again.${
            seen.length ? ` (Wallets seen: ${seen.join(", ")})` : " (No wallet extension detected at all.)"
          }`,
        );
        window.open(QOREX_INSTALL_URL, "_blank", "noopener,noreferrer");
        return;
      }
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as Address[];
      await ensureChain(eth);
      adopt(accounts[0]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect to QoreX.");
    } finally {
      setConnecting(false);
    }
  }, [adopt]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    findQorex().then((eth) => {
      if (!eth || cancelled) return;
      (eth.request({ method: "eth_accounts" }) as Promise<Address[]>).then((a) => a[0] && adopt(a[0])).catch(() => {});
      const onAccounts = (...args: unknown[]) => adopt((args[0] as Address[])[0]);
      eth.on?.("accountsChanged", onAccounts as never);
      cleanup = () => eth.removeListener?.("accountsChanged", onAccounts as never);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [adopt]);

  const value = useMemo(() => ({ account, connecting, error, connect }), [account, connecting, error, connect]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
