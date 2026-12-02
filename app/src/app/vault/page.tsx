"use client";

import { useCallback, useEffect, useState } from "react";
import type { Abi, Address } from "viem";
import TxNote from "@/components/TxNote";
import { auctionAbi, fundraiseAbi, vaultAbi } from "@/lib/abis";
import { publicClient } from "@/lib/clients";
import { ADDRESSES } from "@/lib/config";
import { friendlyError, qor, toWei, when } from "@/lib/format";
import { hasPqcSigner, signIntent } from "@/lib/pqcSigner";
import { useTx } from "@/lib/tx";
import { useWallet } from "@/lib/wallet";

type LockRow = { id: bigint; amount: bigint; unlockTime: bigint; withdrawn: boolean };

export default function VaultPage() {
  const { account } = useWallet();
  const { state, send, busy } = useTx();
  const [locks, setLocks] = useState<LockRow[]>([]);
  const [pending, setPending] = useState<{ name: string; address: Address; abi: Abi; amount: bigint }[]>([]);
  const [amount, setAmount] = useState("");
  const [days, setDays] = useState("30");
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));

  const refresh = useCallback(async () => {
    if (!account) return;
    setNow(Math.floor(Date.now() / 1000));
    if (ADDRESSES.vault) {
      const count = (await publicClient.readContract({ address: ADDRESSES.vault, abi: vaultAbi, functionName: "lockCount", args: [account] })) as bigint;
      const rows: LockRow[] = [];
      for (let i = 0n; i < count; i++) {
        const l = (await publicClient.readContract({ address: ADDRESSES.vault, abi: vaultAbi, functionName: "getLock", args: [account, i] })) as { amount: bigint; unlockTime: bigint; withdrawn: boolean };
        rows.push({ id: i, ...l });
      }
      setLocks(rows.reverse());
    }
    const sources = [
      { name: "Auction payouts", address: ADDRESSES.auction, abi: auctionAbi as Abi },
      { name: "Fundraising payouts", address: ADDRESSES.fundraise, abi: fundraiseAbi as Abi },
    ].filter((s): s is { name: string; address: Address; abi: Abi } => !!s.address);
    setPending(
      await Promise.all(
        sources.map(async (s) => ({
          ...s,
          amount: (await publicClient.readContract({ address: s.address, abi: s.abi, functionName: "pending", args: [account] })) as bigint,
        })),
      ),
    );
  }, [account]);

  useEffect(() => { refresh().catch(() => {}); }, [refresh]);
  useEffect(() => { if (state.status === "done") refresh().catch(() => {}); }, [state.status, refresh]);

  async function withdrawWithProof(address: Address, abi: Abi, amt: bigint) {
    if (!account) return;
    const sig = await signIntent({ contract: address, abi, action: "withdraw payout", account, subject: 0n, amount: amt });
    await send({ address, abi, functionName: "withdrawWithProof", args: [sig], done: "Withdrawn with a post-quantum proof." });
  }

  if (!account) return <div className="page-title"><h1>Vault & payouts</h1><p className="muted">Connect a wallet to see your locks and payouts.</p></div>;

  return (
    <>
      <div className="page-title"><h1>Vault & payouts</h1>
        <p className="muted">Funds only leave to you, and only if your account holds a registered ML-DSA-87 key. A classical key alone cannot move them.</p></div>
      <div className="layout" style={{ paddingTop: 16 }}>
        <section>
          <h2>Your payouts</h2>
          {pending.length === 0 && <p className="muted">Contracts are not configured yet.</p>}
          {pending.map((p) => (
            <div className="panel" key={p.name}>
              <h3>{p.name}</h3>
              <p style={{ fontSize: "1.6rem", margin: "0 0 12px" }}>{qor(p.amount)}</p>
              <button className="btn" disabled={busy || p.amount === 0n} onClick={() => send({ address: p.address, abi: p.abi, functionName: "withdraw", done: "Withdrawn." })}>Withdraw</button>{" "}
              {hasPqcSigner() && (
                <button className="btn ghost" disabled={busy || p.amount === 0n} onClick={() => withdrawWithProof(p.address, p.abi, p.amount).catch((e) => window.alert(friendlyError(e)))}>Withdraw with PQ proof</button>
              )}
            </div>
          ))}
        </section>

        <section>
          <h2>Time-locked vault</h2>
          <div className="panel">
            <div className="row">
              <div className="field"><label htmlFor="va">Amount (QOR)</label><input id="va" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
              <div className="field"><label htmlFor="vd">Lock for (days)</label><input id="vd" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} /></div>
            </div>
            <button className="btn" disabled={busy || !ADDRESSES.vault || !amount}
              onClick={() => ADDRESSES.vault && send({ address: ADDRESSES.vault, abi: vaultAbi, functionName: "deposit", args: [BigInt(now + Number(days) * 86400)], value: toWei(amount), done: "Locked." })}>
              Lock funds
            </button>
          </div>
          {locks.map((l) => (
            <div className="panel" key={String(l.id)}>
              <strong>{qor(l.amount)}</strong>
              <span className="muted small"> · unlocks {when(l.unlockTime)}</span>
              <p style={{ margin: "10px 0 0" }}>
                {l.withdrawn ? <span className="muted">Withdrawn</span> : (
                  <button className="btn small" disabled={busy || BigInt(now) < l.unlockTime}
                    onClick={() => ADDRESSES.vault && send({ address: ADDRESSES.vault, abi: vaultAbi, functionName: "withdraw", args: [l.id], done: "Withdrawn." })}>
                    {BigInt(now) < l.unlockTime ? "Locked" : "Withdraw"}
                  </button>
                )}
              </p>
            </div>
          ))}
        </section>
      </div>
      <TxNote state={state} />
    </>
  );
}
