"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { keccak256, parseAbi, toHex, type Address } from "viem";
import TxNote from "@/components/TxNote";
import { auctionAbi } from "@/lib/abis";
import { ADDRESSES, need } from "@/lib/config";
import { publicClient } from "@/lib/clients";
import { toWei } from "@/lib/format";
import { putJson } from "@/lib/storage";
import { useTx } from "@/lib/tx";
import { useWallet } from "@/lib/wallet";
import { parseAccount } from "@/lib/qorAddress";

const erc721 = parseAbi(["function approve(address to, uint256 tokenId)"]);
const ZERO = "0x0000000000000000000000000000000000000000" as Address;

export default function CreateLot() {
  const router = useRouter();
  const { account } = useWallet();
  const { state, send, busy } = useTx();
  const [f, setF] = useState({
    title: "", category: "Painting", description: "", reserve: "", bidHours: "72", revealHours: "24",
    agent: "", deliveryDays: "14", penalty: "5", nft: "", tokenId: "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!account) return;
    const contract = need(ADDRESSES.auction, "Auction");
    const metadataURI = await putJson({ title: f.title, category: f.category, description: f.description });
    const assetHash = keccak256(toHex(JSON.stringify({ title: f.title, category: f.category, description: f.description })));
    const now = BigInt((await publicClient.getBlock()).timestamp);
    const bidEnd = now + BigInt(Math.round(Number(f.bidHours) * 3600));
    const revealEnd = bidEnd + BigInt(Math.round(Number(f.revealHours) * 3600));
    let agent: Address | undefined;
    try { agent = f.agent.trim() ? parseAccount(f.agent) : undefined; } catch (err) { window.alert(err instanceof Error ? err.message : "Invalid escrow agent address."); return; }
    const hasAgent = Boolean(agent);
    const hasNft = f.nft.startsWith("0x");
    if (hasNft) {
      await send({ address: f.nft as Address, abi: erc721, functionName: "approve", args: [contract, BigInt(f.tokenId || "0")], done: "NFT approved for escrow." });
    }
    const hash = await send({
      address: contract,
      abi: auctionAbi,
      functionName: "createAuction",
      args: [{
        reservePrice: toWei(f.reserve),
        bidEnd,
        revealEnd,
        escrowAgent: agent ?? ZERO,
        deliveryWindow: hasAgent ? BigInt(Number(f.deliveryDays) * 86400) : 0n,
        noRevealPenaltyBps: Math.round(Number(f.penalty) * 100),
        nft: hasNft ? (f.nft as Address) : ZERO,
        tokenId: BigInt(f.tokenId || "0"),
        assetHash,
        metadataURI,
      }],
      done: "Lot listed.",
    });
    if (hash) setTimeout(() => router.push("/auctions"), 1500);
  }

  return (
    <>
      <div className="page-title"><h1>Sell a lot</h1><p className="muted">List a physical asset, with or without an NFT certificate. Bidders will compete with sealed bids.</p></div>
      <form className="panel" onSubmit={(e) => submit(e).catch(() => {})} style={{ maxWidth: 720, marginBottom: 64 }}>
        <div className="field"><label htmlFor="t">Title</label><input id="t" required value={f.title} onChange={set("title")} placeholder="1962 Ferrari 250 GTO" /></div>
        <div className="row">
          <div className="field"><label htmlFor="c">Category</label>
            <select id="c" value={f.category} onChange={set("category")}>
              {["Painting", "Classic car", "Jewelry", "Watch", "Other"].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="r">Reserve price (QOR)</label><input id="r" required inputMode="decimal" value={f.reserve} onChange={set("reserve")} /></div>
        </div>
        <div className="field"><label htmlFor="d">Description</label><textarea id="d" value={f.description} onChange={set("description")} /><p className="hint">This is public. Put provenance, appraisals and condition reports in Documents, where they are encrypted.</p></div>
        <div className="row">
          <div className="field"><label htmlFor="bh">Bidding window (hours)</label><input id="bh" inputMode="decimal" value={f.bidHours} onChange={set("bidHours")} /></div>
          <div className="field"><label htmlFor="rh">Reveal window (hours)</label><input id="rh" inputMode="decimal" value={f.revealHours} onChange={set("revealHours")} /></div>
          <div className="field"><label htmlFor="p">No-reveal penalty (%)</label><input id="p" inputMode="decimal" value={f.penalty} onChange={set("penalty")} /></div>
        </div>
        <div className="row">
          <div className="field"><label htmlFor="a">Escrow agent address (optional)</label><input id="a" value={f.agent} onChange={set("agent")} placeholder="0x…" /><p className="hint">With an agent, payment is held until the buyer confirms delivery or the window passes.</p></div>
          <div className="field"><label htmlFor="dd">Delivery window (days)</label><input id="dd" inputMode="numeric" value={f.deliveryDays} onChange={set("deliveryDays")} /></div>
        </div>
        <div className="row">
          <div className="field"><label htmlFor="n">NFT certificate contract (optional)</label><input id="n" value={f.nft} onChange={set("nft")} placeholder="0x…" /></div>
          <div className="field"><label htmlFor="ti">Token id</label><input id="ti" inputMode="numeric" value={f.tokenId} onChange={set("tokenId")} /></div>
        </div>
        <button className="btn" disabled={busy || !account}>{account ? "List lot" : "Connect a wallet to list"}</button>
        <TxNote state={state} />
      </form>
    </>
  );
}
