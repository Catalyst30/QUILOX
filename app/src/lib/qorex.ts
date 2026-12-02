"use client";

import type { EIP1193Provider } from "viem";

/**
 * Quilox accepts exactly one wallet: QoreX. Nothing else (MetaMask, Rabby, Coinbase...) is ever used,
 * even if it is installed and has claimed `window.ethereum`.
 *
 * QoreX is found through EIP-6963 (multi-wallet discovery), with `window.qorex` / an `isQoreX` flag on
 * `window.ethereum` (or on one of the providers it lists) as fallbacks.
 */
export const QOREX_INSTALL_URL = process.env.NEXT_PUBLIC_QOREX_URL ?? "https://qorechain.io";

type Eip6963Detail = { info: { uuid: string; name: string; rdns: string }; provider: EIP1193Provider };

const isQorexInfo = (i: Eip6963Detail["info"]) => /qorex/i.test(i.name) || /qorex|qorechain/i.test(i.rdns);
const flagged = (p: unknown): p is EIP1193Provider =>
  Boolean(p) && Boolean((p as { isQoreX?: boolean; isQorex?: boolean }).isQoreX ?? (p as { isQorex?: boolean }).isQorex);

let active: EIP1193Provider | undefined;
const seen = new Set<string>();
/** Names of the wallets this browser announced (for error messages only; none of them is used unless it is QoreX). */
export const getSeenWallets = () => Array.from(seen);

/** The QoreX provider found most recently, for code that already has a connected account. */
export const getActiveQorex = () => active;

function discover(timeoutMs: number): Promise<EIP1193Provider | undefined> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (p?: EIP1193Provider) => {
      if (done) return;
      done = true;
      window.removeEventListener("eip6963:announceProvider", onAnnounce as EventListener);
      clearTimeout(timer);
      resolve(p);
    };
    const onAnnounce = (e: CustomEvent<Eip6963Detail>) => {
      if (e.detail?.info) seen.add(`${e.detail.info.name} (${e.detail.info.rdns})`);
      if (e.detail?.info && isQorexInfo(e.detail.info)) finish(e.detail.provider);
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce as EventListener);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    const timer = setTimeout(() => {
      const w = window as unknown as {
        qorex?: { ethereum?: EIP1193Provider } & Partial<EIP1193Provider>;
        ethereum?: EIP1193Provider & { providers?: EIP1193Provider[] };
      };
      const fromNamespace = w.qorex?.ethereum ?? (typeof w.qorex?.request === "function" ? (w.qorex as EIP1193Provider) : undefined);
      const fromList = w.ethereum?.providers?.find(flagged);
      finish(fromNamespace ?? fromList ?? (flagged(w.ethereum) ? w.ethereum : undefined));
    }, timeoutMs);
  });
}

/** Find the QoreX provider, or undefined if QoreX is not installed in this browser. */
export async function findQorex(timeoutMs = 1500): Promise<EIP1193Provider | undefined> {
  if (typeof window === "undefined") return undefined;
  if (active) return active;
  active = await discover(timeoutMs);
  return active; // stays undefined (and is searched for again on the next click) if QoreX is not there
}
