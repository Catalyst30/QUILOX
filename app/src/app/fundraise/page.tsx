"use client";

import { useCallback, useEffect, useState } from "react";
import { keccak256, toHex, type Address } from "viem";
import TxNote from "@/components/TxNote";
import { fundraiseAbi } from "@/lib/abis";
import { publicClient } from "@/lib/clients";
import { ADDRESSES, need } from "@/lib/config";
import { friendlyError, qor, shortQor, toWei, when } from "@/lib/format";
import { hasPqcSigner, signIntent } from "@/lib/pqcSigner";
import { putJson } from "@/lib/storage";
import { useTx } from "@/lib/tx";
import { useWallet } from "@/lib/wallet";
import { parseAccount } from "@/lib/qorAddress";

type Round = {
  creator: Address; approver: Address; deadline: bigint; releaseDelay: bigint; allowlistOn: boolean;
  finalized: boolean; success: boolean; halted: boolean; softCap: bigint; hardCap: bigint;
  minContribution: bigint; raised: bigint; released: bigint; refundPool: bigint;
};
type Ms = { bps: number; unlockTime: bigint; released: boolean };
const STATES = ["Open", "Failed", "Funded", "Halted", "Completed"];

export default function Fundraise() {
  const { account } = useWallet();
  const { state, send, busy } = useTx();
  const [rounds, setRounds] = useState<{ id: bigint; r: Round; st: number; ms: Ms[]; mine: bigint; req: bigint[] }[]>([]);
  const [amt, setAmt] = useState<Record<string, string>>({});
  const [f, setF] = useState({ title: "", soft: "", hard: "", min: "1", days: "14", delay: "2", approver: "", splits: "40,60", gapDays: "30", allowlist: false });
  const address = ADDRESSES.fundraise;

  const refresh = useCallback(async () => {
    if (!address) return;
    const count = (await publicClient.readContract({ address, abi: fundraiseAbi, functionName: "roundCount" })) as bigint;
    const out = [];
    for (let id = count; id >= 1n && out.length < 12; id--) {
      const rd = (id_: bigint, fn: string, args: readonly unknown[]) => publicClient.readContract({ address, abi: fundraiseAbi, functionName: fn as never, args: args as never });
      const [r, st, n] = await Promise.all([rd(id, "getRound", [id]), rd(id, "state", [id]), rd(id, "milestoneCount", [id])]);
      const ms: Ms[] = []; const req: bigint[] = [];
      for (let i = 0n; i < (n as bigint); i++) {
        ms.push((await rd(id, "getMilestone", [id, i])) as Ms);
        req.push(BigInt((await rd(id, "releaseRequestedAt", [id, i])) as bigint));
      }
      const mine = account ? ((await rd(id, "contributions", [id, account])) as bigint) : 0n;
      out.push({ id, r: r as Round, st: Number(st), ms, mine, req });
    }
    setRounds(out);
  }, [address, account]);

  useEffect(() => { refresh().catch(() => {}); }, [refresh]);
  useEffect(() => { if (state.status === "done") refresh().catch(() => {}); }, [state.status, refresh]);

  const call = (functionName: string, args: readonly unknown[], done: string, value?: bigint) =>
    send({ address: need(address, "Fundraising"), abi: fundraiseAbi, functionName, args, value, done });

  async function approve(id: bigint, index: bigint, r: Round) {
    if (!account) return;
    const bps = BigInt((await publicClient.readContract({ address: need(address, "Fundraising"), abi: fundraiseAbi, functionName: "getMilestone", args: [id, index] }) as Ms).bps);
    const last = index === BigInt(rounds.find((x) => x.id === id)!.ms.length - 1);
    const amount = last ? r.raised - r.released : (r.raised * bps) / 10000n;
    const sig = await signIntent({ contract: need(address, "Fundraising"), abi: fundraiseAbi, action: "approve release", account, subject: (id << 8n) | index, amount });
    await call("approveRelease", [id, index, sig], "Release approved with a post-quantum signature.");
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    let approver: Address;
    try { approver = parseAccount(f.approver); } catch (err) { window.alert(err instanceof Error ? err.message : "Invalid approver address."); return; }
    const splits = f.splits.split(",").map((s) => Math.round(Number(s) * 100));
    const now = BigInt((await publicClient.getBlock()).timestamp);
    const deadline = now + BigInt(Math.round(Number(f.days) * 86400));
    const unlocks = splits.map((_, i) => deadline + BigInt(i * Number(f.gapDays) * 86400));
    const metadataURI = await putJson({ title: f.title });
    await call("createRound", [{
      softCap: toWei(f.soft), hardCap: toWei(f.hard), minContribution: toWei(f.min), deadline,
      releaseDelay: BigInt(Math.round(Number(f.delay) * 86400)), approver,
      allowlistOn: f.allowlist, dossierHash: keccak256(toHex(f.title)), metadataURI,
      milestoneBps: splits, milestoneUnlock: unlocks,
    }], "Round created.");
  }

  const now = BigInt(Math.floor(Date.now() / 1000));
  return (
    <>
      <div className="page-title"><h1>Raise capital</h1>
        <p className="muted">Private rounds with caps and milestone releases. The creator cannot pull funds: every release needs a post-quantum-signed approval from an independent approver, and investors can recover the unreleased balance if the round is halted.</p></div>
      <div className="layout" style={{ paddingTop: 16 }}>
        <section>
          {rounds.length === 0 && <p className="muted">No rounds yet.</p>}
          {rounds.map(({ id, r, st, ms, mine, req }) => {
            const me = account?.toLowerCase();
            const pct = r.hardCap ? Number((r.raised * 100n) / r.hardCap) : 0;
            return (
              <div className="panel" key={String(id)}>
                <h3>Round {String(id)} · {STATES[st]}</h3>
                <div className="progress"><span style={{ width: `${pct}%` }} /></div>
                <p className="small muted">{qor(r.raised)} raised · soft cap {qor(r.softCap)} · hard cap {qor(r.hardCap)} · closes {when(r.deadline)} · creator {shortQor(r.creator)} · approver {shortQor(r.approver)}</p>
                {st === 0 && now < r.deadline && (
                  <div className="row" style={{ alignItems: "end" }}>
                    <div className="field" style={{ margin: 0 }}><label htmlFor={`i${id}`}>Invest (QOR)</label><input id={`i${id}`} inputMode="decimal" value={amt[String(id)] ?? ""} onChange={(e) => setAmt({ ...amt, [String(id)]: e.target.value })} /></div>
                    <button className="btn" disabled={busy || !account} onClick={() => call("invest", [id], "Invested.", toWei(amt[String(id)] ?? "0"))}>Invest</button>
                  </div>
                )}
                {st === 0 && (now >= r.deadline || r.raised === r.hardCap) && <button className="btn" disabled={busy} onClick={() => call("finalize", [id], "Round closed.")}>Close round</button>}
                {(st === 1 || st === 3) && mine > 0n && <button className="btn" disabled={busy} onClick={() => call("claimRefund", [id], "Refund credited. Withdraw from Vault & payouts.")}>Claim refund</button>}
                {(st === 2 || st === 4 || st === 3) && ms.map((m, i) => (
                  <p key={i} className="small" style={{ margin: "8px 0" }}>
                    Milestone {i + 1}: {m.bps / 100}% · unlocks {when(m.unlockTime)} · {m.released ? "released" : req[i] > 0n ? "release requested" : "pending"}{" "}
                    {me === r.creator.toLowerCase() && st === 2 && !m.released && req[i] === 0n && now >= m.unlockTime && (i === 0 || ms[i - 1].released) && <button className="btn small" disabled={busy} onClick={() => call("requestRelease", [id, BigInt(i)], "Release requested.")}>Request</button>}
                    {me === r.approver.toLowerCase() && st === 2 && req[i] > 0n && !m.released && (<>
                      <button className="btn small" disabled={busy || !hasPqcSigner() || now < req[i] + r.releaseDelay} title={hasPqcSigner() ? undefined : "Needs a wallet that can sign with your ML-DSA-87 key (QoreChain message signing)."} onClick={() => approve(id, BigInt(i), r).catch((e) => window.alert(friendlyError(e)))}>Approve</button>{" "}
                      {!hasPqcSigner() && <span className="muted small">Approval needs QoreChain message signing in your wallet. </span>}
                      <button className="btn small ghost" disabled={busy} onClick={() => call("rejectRelease", [id, BigInt(i)], "Release rejected.")}>Reject</button>
                    </>)}
                  </p>
                ))}
                {me === r.approver.toLowerCase() && st === 2 && <button className="btn small ghost" disabled={busy} onClick={() => call("halt", [id], "Round halted. Investors can reclaim the unreleased balance.")}>Halt round</button>}
              </div>
            );
          })}
        </section>
        <aside>
          <form className="panel" onSubmit={(e) => create(e).catch(() => {})}>
            <h3>Open a round</h3>
            <div className="field"><label htmlFor="ft">Name</label><input id="ft" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
            <div className="row">
              <div className="field"><label htmlFor="fs">Soft cap (QOR)</label><input id="fs" required value={f.soft} onChange={(e) => setF({ ...f, soft: e.target.value })} /></div>
              <div className="field"><label htmlFor="fh">Hard cap (QOR)</label><input id="fh" required value={f.hard} onChange={(e) => setF({ ...f, hard: e.target.value })} /></div>
            </div>
            <div className="field"><label htmlFor="fa">Approver address</label><input id="fa" required value={f.approver} onChange={(e) => setF({ ...f, approver: e.target.value })} placeholder="0x…" /><p className="hint">Must hold a registered ML-DSA-87 key and differ from you.</p></div>
            <div className="field"><label htmlFor="fp">Milestone split (%, comma separated)</label><input id="fp" value={f.splits} onChange={(e) => setF({ ...f, splits: e.target.value })} /><p className="hint">Must add up to 100. Milestones unlock {f.gapDays} days apart after the round closes.</p></div>
            <div className="row">
              <div className="field"><label htmlFor="fd">Open for (days)</label><input id="fd" value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></div>
              <div className="field"><label htmlFor="fy">Approval wait (days)</label><input id="fy" value={f.delay} onChange={(e) => setF({ ...f, delay: e.target.value })} /></div>
            </div>
            <div className="field"><label><input type="checkbox" style={{ width: "auto", marginRight: 8 }} checked={f.allowlist} onChange={(e) => setF({ ...f, allowlist: e.target.checked })} />Invite-only (allowlist)</label></div>
            <button className="btn" disabled={busy || !account}>Open round</button>
          </form>
          <TxNote state={state} />
        </aside>
      </div>
    </>
  );
}
