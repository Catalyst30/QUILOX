"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { encodeAbiParameters, keccak256, type Address } from "viem";
import SealMark from "@/components/SealMark";
import Countdown from "@/components/Countdown";
import TxNote from "@/components/TxNote";
import { auctionAbi } from "@/lib/abis";
import { publicClient } from "@/lib/clients";
import { ADDRESSES, CHAIN_ID } from "@/lib/config";
import { isZero, qor, short, shortQor, toWei, when } from "@/lib/format";
import { loadAuction, loadMetaFor, STAGES, type AuctionData, type LotMeta } from "@/lib/listings";
import { loadBid, newSalt, saveBid, sealedRefOf } from "@/lib/bids";
import { createKemKeys, loadKemKeys } from "@/lib/keys";
import { sealBytes } from "@/lib/seal";
import { useTx } from "@/lib/tx";
import { useWallet } from "@/lib/wallet";

const ESCROW = ["No escrow", "Held in escrow", "In dispute", "Released"];

export default function AuctionPage() {
  const params = useParams<{ id: string }>();
  const id = BigInt(params.id);
  const { account } = useWallet();
  const { state, send, busy } = useTx();
  const [data, setData] = useState<{ auction: AuctionData; stage: number }>();
  const [meta, setMeta] = useState<LotMeta>();
  const [error, setError] = useState<string>();
  const [amount, setAmount] = useState("");
  const [deposit, setDeposit] = useState("");
  const [topUp, setTopUp] = useState("0");

  const refresh = useCallback(() => {
    loadAuction(id).then(setData).catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load lot."));
    loadMetaFor([id]).then((m) => setMeta(m.get(String(id))));
  }, [id]);
  useEffect(refresh, [refresh]);
  useEffect(() => {
    if (state.status === "done") refresh();
  }, [state.status, refresh]);

  if (!ADDRESSES.auction) return <div className="note" role="alert">The auction contract address is not configured. Set NEXT_PUBLIC_AUCTION_ADDRESS in app/.env.local.</div>;
  if (error) return <div className="note" role="alert">{error}</div>;
  if (!data) return <p className="muted page-title">Loading lot…</p>;

  const { auction: a, stage } = data;
  const contract = ADDRESSES.auction;
  const me = account?.toLowerCase();
  const isSeller = me === a.seller.toLowerCase();
  const isWinner = me && !isZero(a.winner) && me === a.winner.toLowerCase();
  const isAgent = me && !isZero(a.escrowAgent) && me === a.escrowAgent.toLowerCase();
  const secret = account ? loadBid(contract, id, account) : null;
  const call = (functionName: string, args: readonly unknown[], done: string, value?: bigint) =>
    send({ address: contract, abi: auctionAbi, functionName, args, value, done });

  async function placeBid() {
    if (!account) return;
    const amt = toWei(amount);
    const dep = toWei(deposit || amount);
    const salt = newSalt();
    // Same encoding as SealedAuction.commitmentOf: abi.encode(chainid, this, id, bidder, amount, salt)
    const commitment = keccak256(
      encodeAbiParameters(
        [{ type: "uint256" }, { type: "address" }, { type: "uint256" }, { type: "address" }, { type: "uint256" }, { type: "bytes32" }],
        [BigInt(CHAIN_ID), contract, id, account, amt, salt],
      ),
    );
    const onChain = await publicClient.readContract({ address: contract, abi: auctionAbi, functionName: "commitmentOf", args: [id, account, amt, salt] });
    if (onChain !== commitment) throw new Error("Commitment mismatch with the contract. Check the chain id setting.");

    // Sealed backup of the bid secret, readable only by the bidder (ML-KEM-1024), referenced on-chain by hash.
    const keys = loadKemKeys(account) ?? createKemKeys(account);
    const bundle = await sealBytes(
      new TextEncoder().encode(JSON.stringify({ amount: amt.toString(), salt })),
      { name: `bid-${id}.json`, mime: "application/json" },
      [{ address: account, kemPublicKey: keys.publicKey }],
    );
    const sealedRef = sealedRefOf(JSON.stringify(bundle));
    saveBid(contract, id, account, { amount: amt.toString(), salt, deposit: dep.toString() });
    await call("placeBid", [id, commitment, sealedRef], "Bid sealed. Your amount stays hidden until the reveal.", dep);
  }

  return (
    <div className="layout">
      <div>
        <p className="muted small">Lot {String(id)} · {meta?.category ?? "Real-world asset"}</p>
        <h1 style={{ fontSize: "clamp(2rem,5vw,3.2rem)" }}>{meta?.title ?? `Lot ${id}`}</h1>
        {meta?.image && <img src={meta.image} alt={meta.title ?? `Lot ${id}`} style={{ width: "100%", maxHeight: 420, objectFit: "cover", border: "1px solid var(--line)", margin: "0 0 16px" }} />}
        {meta?.description && <p>{meta.description}</p>}
        <dl className="facts">
          <dt>Seller</dt><dd title={a.seller}>{shortQor(a.seller)}{isSeller && " (you)"}</dd>
          <dt>Reserve</dt><dd>{qor(a.reservePrice)}</dd>
          <dt>Bidding closes</dt><dd>{when(a.bidEnd)}</dd>
          <dt>Reveal ends</dt><dd>{when(a.revealEnd)}</dd>
          <dt>Sealed bids</dt><dd>{String(a.bidCount)}</dd>
          <dt>Delivery escrow</dt>
          <dd>{isZero(a.escrowAgent) ? "None. The seller is paid at settlement." : `Agent ${shortQor(a.escrowAgent)}, ${Number(a.deliveryWindow) / 86400} day window`}</dd>
          {a.noRevealPenaltyBps > 0 && (<><dt>No-reveal penalty</dt><dd>{a.noRevealPenaltyBps / 100}% of collateral</dd></>)}
          {!isZero(a.nft) && (<><dt>NFT certificate</dt><dd>{short(a.nft)} #{String(a.tokenId)}</dd></>)}
          <dt>Dossier hash</dt><dd>{a.assetHash}</dd>
        </dl>
        {stage >= 3 && !isZero(a.winner) && (
          <div className="note ok">Winning bid {qor(a.winningBid)} by {shortQor(a.winner)}. Escrow: {ESCROW[a.escrow]}.</div>
        )}
        {stage >= 2 && isZero(a.winner) && stage !== 4 && <div className="note">No bid met the reserve.</div>}
      </div>

      <aside>
        <div className="panel">
          <p style={{ display: "flex", alignItems: "center", gap: 12, margin: 0 }}>
            <SealMark size={44} open={stage >= 1} label={STAGES[stage]} />
            <strong>{STAGES[stage]}</strong>
          </p>
          <p className="muted small">
            {stage === 0 && <Countdown to={a.bidEnd} prefix="Bidding closes in " />}
            {stage === 1 && <Countdown to={a.revealEnd} prefix="Reveal ends in " />}
          </p>

          {stage === 0 && (isSeller || isAgent) && (
            <div className="note" role="status">
              {isSeller ? "You are the seller of this lot, so you can't bid on it." : "You are the escrow agent for this lot, so you can't bid on it."} Connect a different account to bid.
            </div>
          )}

          {stage === 0 && !isSeller && !isAgent && (
            <>
              <div className="field">
                <label htmlFor="amt">Your bid (QOR)</label>
                <input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="dep">Collateral to lock (QOR)</label>
                <input id="dep" inputMode="decimal" placeholder={amount || "at least the reserve"} value={deposit} onChange={(e) => setDeposit(e.target.value)} />
                <p className="hint">Collateral is public and must cover your bid and the reserve. Lock a round number above your bid to hide your ceiling. Unused collateral is refunded.</p>
              </div>
              <button className="btn" disabled={busy || !account || !amount} onClick={() => placeBid().catch(() => {})}>Seal my bid</button>
              {secret && <p className="hint">A bid secret for this lot is saved in this browser.</p>}
            </>
          )}

          {stage === 1 && secret && (
            <>
              <div className="field">
                <label htmlFor="top">Add collateral while revealing (QOR, optional)</label>
                <input id="top" inputMode="decimal" value={topUp} onChange={(e) => setTopUp(e.target.value)} />
              </div>
              <button className="btn wax" disabled={busy} onClick={() => call("revealBid", [id, BigInt(secret.amount), secret.salt], "Bid revealed.", toWei(topUp))}>
                Reveal my bid ({qor(BigInt(secret.amount))})
              </button>
            </>
          )}
          {stage === 1 && !secret && <p className="muted">Bids are being revealed. No bid secret for this lot was found in this browser.</p>}

          {stage === 2 && <button className="btn" disabled={busy} onClick={() => call("finalize", [id], "Auction settled.")}>Settle auction</button>}

          {stage === 3 && (
            <>
              <button className="btn" disabled={busy || !account} onClick={() => call("claimRefund", [id], "Refund credited. Withdraw it from Vault & payouts.")}>Claim my refund</button>
              {isWinner && a.escrow === 1 && (
                <p>
                  <button className="btn" disabled={busy} onClick={() => call("confirmDelivery", [id], "Delivery confirmed. Seller paid.")}>Confirm delivery</button>{" "}
                  <button className="btn ghost" disabled={busy} onClick={() => call("openDispute", [id], "Dispute opened.")}>Open dispute</button>
                </p>
              )}
              {isSeller && a.escrow === 1 && (
                <button className="btn" disabled={busy} onClick={() => call("claimProceeds", [id], "Proceeds released.")}>Claim proceeds</button>
              )}
              {isAgent && a.escrow === 2 && (
                <p>
                  <button className="btn" disabled={busy} onClick={() => call("resolveDispute", [id, true], "Resolved for seller.")}>Pay seller</button>{" "}
                  <button className="btn ghost" disabled={busy} onClick={() => call("resolveDispute", [id, false], "Resolved for buyer.")}>Refund buyer</button>
                </p>
              )}
              {a.escrow === 1 && <p className="hint">Escrow releases to the seller automatically after {when(a.releaseAt)} unless the buyer opens a dispute.</p>}
            </>
          )}

          {isSeller && stage <= 2 && a.bidCount === 0n && (
            <p><button className="btn ghost" disabled={busy} onClick={() => call("cancel", [id], "Auction cancelled.")}>Cancel auction</button></p>
          )}
          <TxNote state={state} />
        </div>
      </aside>
    </div>
  );
}
