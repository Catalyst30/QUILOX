"use client";

import type { EIP1193Provider } from "viem";

/**
 * Quilox accepts exactly one wallet: QoreX. Nothing else (MetaMask, Rabby, Coinbase...) is ever used,
 * even if it is installed and has claimed `window.ethereum`.
 *
 * QoreX is found through EIP-6963 (multi-wallet discovery). Fallbacks: `window.qorex` / `window.qorechain`,
 * or a QoreX flag on `window.ethereum` (or on one of the providers it lists).
 * Matching is deliberately loose (anything containing "qore"), because QoreX's exact id is not documented.
 */
export const QOREX_INSTALL_URL = process.env.NEXT_PUBLIC_QOREX_URL ?? "https://addons.mozilla.org/firefox/addon/qorex/";

type Info = { uuid?: string; name?: string; rdns?: string };
type Eip6963Detail = { info: Info; provider: EIP1193Provider };
type AnyProvider = EIP1193Provider & Record<string, unknown>;

const QORE = /qore/i;
const isQorexInfo = (i?: Info) => !!i && (QORE.test(i.name ?? "") || QORE.test(i.rdns ?? ""));

/** True if the provider carries any flag whose name contains "qore" (isQoreX, isQorex, isQoreChain...). */
const flagged = (p: unknown): p is EIP1193Provider => {
  if (!p || typeof p !== "object") return false;
  try {
    return Object.keys(p as object).some((k) => QORE.test(k) && Boolean((p as Record<string, unknown>)[k]));
  } catch {
    return false;
  }
};

const announced = new Map<string, Eip6963Detail>();
let active: EIP1193Provider | undefined;
let listening = false;

function onAnnounce(e: Event) {
  const d = (e as CustomEvent<Eip6963Detail>).detail;
  if (!d?.info || !d.provider) return;
  announced.set(d.info.uuid || `${d.info.name}|${d.info.rdns}`, d);
}

/** Start listening as early as possible so announcements are never missed. */
export function startQorexDiscovery() {
  if (typeof window === "undefined") return;
  if (!listening) {
    listening = true;
    window.addEventListener("eip6963:announceProvider", onAnnounce);
  }
  window.dispatchEvent(new Event("eip6963:requestProvider"));
}

function lookup(): EIP1193Provider | undefined {
  for (const d of announced.values()) if (isQorexInfo(d.info)) return d.provider;
  const w = window as unknown as Record<string, unknown> & {
    ethereum?: AnyProvider & { providers?: unknown[] };
  };
  for (const key of ["qorex", "qoreX", "QoreX", "qorechain", "qoreChain"]) {
    const ns = w[key] as (Partial<EIP1193Provider> & { ethereum?: EIP1193Provider }) | undefined;
    if (ns?.ethereum && typeof ns.ethereum.request === "function") return ns.ethereum;
    if (ns && typeof ns.request === "function") return ns as EIP1193Provider;
  }
  const fromList = w.ethereum?.providers?.find(flagged) as EIP1193Provider | undefined;
  if (fromList) return fromList;
  if (flagged(w.ethereum)) return w.ethereum;
  return undefined;
}

/** What this browser exposes, for the on-screen error (none of these is used unless it is QoreX). */
export function getDiagnostics(): string {
  if (typeof window === "undefined") return "";
  const seen = Array.from(announced.values()).map((d) => `${d.info.name} [${d.info.rdns}]`);
  const eth = (window as unknown as { ethereum?: Record<string, unknown> }).ethereum;
  const flags = eth ? Object.keys(eth).filter((k) => /^is[A-Z]/.test(k) && eth[k] === true) : [];
  return [
    seen.length ? `announced wallets: ${seen.join(", ")}` : "no wallet announced itself",
    eth ? `window.ethereum present (${flags.join(", ") || "no flags"})` : "no window.ethereum",
  ].join("; ");
}

/** The QoreX provider found most recently, for code that already has a connected account. */
export const getActiveQorex = () => active;

/** Find the QoreX provider, or undefined if QoreX is not installed / not enabled for this site. */
export async function findQorex(timeoutMs = 4000): Promise<EIP1193Provider | undefined> {
  if (typeof window === "undefined") return undefined;
  if (active) return active;
  startQorexDiscovery();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const p = lookup();
    if (p) {
      active = p;
      return p;
    }
    await new Promise((r) => setTimeout(r, 250));
    window.dispatchEvent(new Event("eip6963:requestProvider")); // ask again: extensions can load after the page
  }
  return undefined; // not cached, so the next click searches again
}
