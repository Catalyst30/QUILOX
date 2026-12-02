import type { Address } from "viem";
import { auctionAbi } from "./abis";
import { publicClient } from "./clients";
import { ADDRESSES, DEPLOY_BLOCK } from "./config";
import { getJson } from "./storage";

export type LotMeta = { title: string; description?: string; category?: string; image?: string; provenance?: string };

export type AuctionData = {
  seller: Address;
  escrowAgent: Address;
  nft: Address;
  bidEnd: bigint;
  revealEnd: bigint;
  deliveryWindow: bigint;
  releaseAt: bigint;
  noRevealPenaltyBps: number;
  finalized: boolean;
  cancelled: boolean;
  escrow: number;
  tokenId: bigint;
  reservePrice: bigint;
  assetHash: `0x${string}`;
  winner: Address;
  winningBid: bigint;
  bidCount: bigint;
};

export const STAGES = ["Bidding open", "Reveal phase", "Ready to settle", "Settled", "Cancelled"] as const;

export async function loadAuction(id: bigint) {
  const address = ADDRESSES.auction;
  if (!address) throw new Error("Auction contract address is not configured.");
  const [auction, stage] = await Promise.all([
    publicClient.readContract({ address, abi: auctionAbi, functionName: "getAuction", args: [id] }),
    publicClient.readContract({ address, abi: auctionAbi, functionName: "stage", args: [id] }),
  ]);
  return { auction: auction as unknown as AuctionData, stage: Number(stage) };
}

const LOG_CHUNK = 9000n; // the RPC rejects eth_getLogs ranges above 10,000 blocks

export async function loadMetaFor(ids: bigint[]): Promise<Map<string, LotMeta>> {
  const address = ADDRESSES.auction;
  const out = new Map<string, LotMeta>();
  if (!address || ids.length === 0) return out;
  const wanted = new Set(ids.map(String));
  try {
    const latest = await publicClient.getBlockNumber();
    let to = latest;
    // Walk backwards in chunks so recent lots are found first, and stop once all are found.
    while (to >= DEPLOY_BLOCK && out.size < wanted.size) {
      const from = to - LOG_CHUNK + 1n > DEPLOY_BLOCK ? to - LOG_CHUNK + 1n : DEPLOY_BLOCK;
      const logs = await publicClient.getContractEvents({
        address,
        abi: auctionAbi,
        eventName: "AuctionCreated",
        fromBlock: from,
        toBlock: to,
      });
      await Promise.all(
        logs.map(async (l) => {
          const args = l.args as { id?: bigint; metadataURI?: string };
          if (args.id === undefined || !args.metadataURI || !wanted.has(String(args.id))) return;
          try {
            out.set(String(args.id), await getJson<LotMeta>(args.metadataURI));
          } catch {
            /* metadata is best-effort; the lot still renders from chain data */
          }
        }),
      );
      if (from === DEPLOY_BLOCK) break;
      to = from - 1n;
    }
  } catch {
    /* log lookup is best-effort; lots still render from chain data without titles */
  }
  return out;
}

export async function loadRecentLots(limit = 24) {
  const address = ADDRESSES.auction;
  if (!address) return { lots: [], meta: new Map<string, LotMeta>() };
  const count = (await publicClient.readContract({ address, abi: auctionAbi, functionName: "auctionCount" })) as bigint;
  const ids: bigint[] = [];
  for (let i = count; i >= 1n && ids.length < limit; i--) ids.push(i);
  const lots = await Promise.all(ids.map(async (id) => ({ id, ...(await loadAuction(id)) })));
  const meta = await loadMetaFor(ids);
  return { lots, meta };
}
