"use client";

import Link from "next/link";
import { useWallet } from "@/lib/wallet";
import { usePqStatus } from "@/lib/pqStatus";

const steps = [
  { t: "Get your Ethereum-style account", d: "In QoreX open your account and tap “Use Ethereum account” (coin 60). It shows a new qor1… address. This is the account Quilox uses." },
  { t: "Fund it", d: "Switch back to the account that holds your test QOR and send about 10 QOR to that qor1… address. Check the end of the address before you confirm." },
  { t: "Wake your post-quantum key", d: "Switch to the Ethereum account and send a small transfer from it (for example 0.1 QOR). That registers your ML-DSA-87 key." },
  { t: "Open an EVM access window", d: "In QoreX open Security, then EVM access window. Choose 1000 blocks, 30 transactions and a spending cap of 5 to 20 QOR. When it runs out, open a new one." },
  { t: "Connect on Quilox", d: "Tap Connect wallet and approve the Ethereum account. The badge turns green: PQ key ✓ · window live." },
  { t: "Sell or bid", d: "Sell a lot from the top menu. To bid, open a lot, enter your bid and collateral, then tap Seal my bid. The seller and the escrow agent can't bid on their own lot." },
  { t: "Reveal, settle, withdraw", d: "When bidding closes, open the lot and tap Reveal my bid from the same browser you bid in. After the reveal ends, tap Settle auction. Collect your money in Vault & payouts." },
];

function Tick({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <li style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
      <span className={`badge ${ok ? "ok" : "warn"}`}>{ok ? "Done" : "To do"}</span>
      <span>
        <strong>{label}</strong>
        {!ok && <span className="muted small" style={{ display: "block" }}>{hint}</span>}
      </span>
    </li>
  );
}

export default function GuidePage() {
  const { account, connect, connecting } = useWallet();
  const status = usePqStatus(account);
  const ok = status && status !== "error" ? status : undefined;

  return (
    <div>
      <div className="page-title">
        <h1>How to use Quilox</h1>
        <p className="muted">A short video and a step-by-step guide. Nothing here has real value yet: this is the QoreChain Diana testnet.</p>
      </div>

      <div className="panel" style={{ padding: 12, marginTop: 16 }}>
        <video
          controls
          preload="metadata"
          playsInline
          poster="/walkthrough-poster.jpg"
          style={{ width: "100%", borderRadius: 8, display: "block" }}
        >
          <source src="/quilox-walkthrough.mp4" type="video/mp4" />
          Your browser can't play this video. <a href="/quilox-walkthrough.mp4">Download it</a>.
        </video>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>An animated illustration of the steps. Menu names in QoreX may differ slightly.</p>

      <h2 style={{ marginTop: 48 }}>Your setup checklist</h2>
      <p className="muted small">This updates by itself every 30 seconds for the account you connect.</p>
      <div className="panel">
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          <Tick ok={Boolean(account)} label="Wallet connected" hint="Tap Connect wallet and approve the Ethereum account in QoreX." />
          <Tick ok={Boolean(ok?.registered)} label="Post-quantum key registered" hint="In QoreX, send a small transfer from your Ethereum account (step 3 below)." />
          <Tick ok={Boolean(ok?.live)} label="EVM access window open" hint="In QoreX open Security → EVM access window (step 4 below)." />
        </ul>
        {!account && (
          <p style={{ marginTop: 16 }}>
            <button className="btn small" onClick={connect} disabled={connecting}>{connecting ? "Connecting…" : "Connect wallet"}</button>
          </p>
        )}
        {ok?.registered && ok.live && (
          <div className="note ok" role="status">You're ready. <Link href="/auctions">Browse lots</Link> or <Link href="/create">sell one</Link>.</div>
        )}
      </div>

      <h2 style={{ marginTop: 48 }}>Step by step</h2>
      <ol style={{ paddingLeft: 0, listStyle: "none", margin: 0 }}>
        {steps.map((s, i) => (
          <li key={s.t} className="panel" style={{ marginBottom: 12, display: "flex", gap: 16 }}>
            <span className="serif lot-no" style={{ minWidth: 36 }}>{i + 1}</span>
            <span>
              <strong>{s.t}</strong>
              <span className="muted" style={{ display: "block", marginTop: 4 }}>{s.d}</span>
            </span>
          </li>
        ))}
      </ol>

      <h2 style={{ marginTop: 48 }}>If something fails</h2>
      <div className="panel">
        <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>
          <li><strong>Red badge or banner:</strong> your window ran out. Open a new one in QoreX and wait about 30 seconds.</li>
          <li><strong>“Not authorized by the user”:</strong> disconnect this site in QoreX, reload, then connect again with the right account selected.</li>
          <li><strong>Can't bid:</strong> you may be the seller or the escrow agent. Connect a different account.</li>
          <li><strong>Every account needs its own key and its own window.</strong> Repeat steps 2 to 4 for each account you use.</li>
        </ul>
      </div>
    </div>
  );
}
