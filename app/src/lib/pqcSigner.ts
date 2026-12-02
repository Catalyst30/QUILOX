"use client";

import { bytesToHex, hexToBytes, type Abi, type Address, type Hex } from "viem";
import { publicClient } from "./clients";
import { COSMOS_CHAIN_ID } from "./config";
import { toQorAddress } from "./qorAddress";

/**
 * Proof-gated actions (withdrawWithProof, approveRelease) need an ML-DSA-87 signature over the exact bytes
 * the contract returns from `intentMessage`. Producing that signature requires the user's ML-DSA-87 key,
 * which lives in QoreX (or any signer you wire in here). Implement `PqcSigner` with your wallet's
 * message-signing call (QoreSign / signArbitrary) and register it once at startup:
 *
 *   setPqcSigner({ signMessage: async (messageHex) => ... return signatureHex });
 *
 * Until a signer is registered the app falls back to the standard key-gated actions, which already require
 * a registered, possession-proven ML-DSA-87 key on-chain.
 */
export interface PqcSigner {
  /** Sign the raw bytes (hex) exactly as given. Must return the 4627-byte ML-DSA-87 signature as hex. */
  signMessage(messageHex: Hex): Promise<Hex>;
}

let signer: PqcSigner | null = null;
export const setPqcSigner = (s: PqcSigner | null) => {
  signer = s;
};
export const hasPqcSigner = () => signer !== null;

export async function signIntent(args: {
  contract: Address;
  abi: Abi;
  action: string;
  account: Address;
  subject: bigint;
  amount: bigint;
}): Promise<Hex> {
  if (!signer) throw new Error("No post-quantum signer is connected. See app/src/lib/pqcSigner.ts.");
  const message = (await publicClient.readContract({
    address: args.contract,
    abi: args.abi,
    functionName: "intentMessage",
    args: [args.action, args.account, args.subject, args.amount],
  })) as Hex;
  return signer.signMessage(message);
}

/**
 * A Keplr-compatible wallet's `signArbitrary` request. QoreChain "Message signing v1" defines the result as
 * { signatureType: "ml-dsa-87-hybrid", classical: {...}, pq: { algorithmId: 1, signature: <base64> } }, where
 *   pq.signature = ML-DSA-87.Sign(sk, UTF-8("qorechain-msg-v1|" + chainId + "|") || data, ctx = "").
 * The wallet adds the "qorechain-msg-v1|<chainId>|" prefix itself, so this adapter hands it only the text that
 * follows the prefix, and returns the raw ML-DSA-87 signature the Quilox contracts verify with pqcVerify.
 */
export type SignArbitraryProvider = {
  signArbitrary(chainId: string, signer: string, data: string | Uint8Array): Promise<unknown>;
};

export function createSignArbitrarySigner(
  provider: SignArbitraryProvider,
  cosmosChainId: string,
  signerQorAddress: string,
): PqcSigner {
  const prefix = `qorechain-msg-v1|${cosmosChainId}|`;
  return {
    async signMessage(messageHex: Hex): Promise<Hex> {
      const text = new TextDecoder().decode(hexToBytes(messageHex));
      if (!text.startsWith(prefix)) {
        throw new Error("The contract's message prefix does not match this chain id. Check MESSAGE_PREFIX and NEXT_PUBLIC_COSMOS_CHAIN_ID.");
      }
      const result = (await provider.signArbitrary(cosmosChainId, signerQorAddress, text.slice(prefix.length))) as {
        pq?: { signature?: string };
      };
      const b64 = result?.pq?.signature;
      if (!b64) throw new Error("The wallet did not return an ML-DSA-87 signature (expected the ml-dsa-87-hybrid format).");
      const bin = atob(b64);
      return bytesToHex(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    },
  };
}

type WalletWithSigning = SignArbitraryProvider & { enable?: (chainId: string) => Promise<unknown> };

/**
 * Best effort: if this browser has a Keplr-style wallet that exposes `signArbitrary` (QoreX's Cosmos side),
 * register it so the "Approve" and "Withdraw with PQ proof" buttons work. If it is missing, or it returns
 * something that is not an ML-DSA-87 signature, the action stops with a clear message and nothing is sent.
 */
export function autoWirePqcSigner(account: Address): boolean {
  setPqcSigner(null);
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  const provider = (w.qorex ?? w.keplr) as WalletWithSigning | undefined;
  if (!provider || typeof provider.signArbitrary !== "function") return false;
  const wrapped: SignArbitraryProvider = {
    async signArbitrary(chainId, signer, data) {
      try {
        await provider.enable?.(chainId);
      } catch {
        /* the wallet may not need an explicit enable */
      }
      return provider.signArbitrary(chainId, signer, data);
    },
  };
  setPqcSigner(createSignArbitrarySigner(wrapped, COSMOS_CHAIN_ID, toQorAddress(account)));
  return true;
}
