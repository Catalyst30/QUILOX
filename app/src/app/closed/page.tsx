"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ADDRESSES } from "@/lib/config";
import { isZero, qor, shortQor } from "@/lib/format";
import { loadRecentLots, type AuctionData, type LotMeta } from "@/lib/listings";

type Lot = { id: bigint; auction: AuctionData; stage: number };

// Stages from the contract: 0 bidding, 1 reveal, 2 ready to settle, 3 settled, 4 cancelled.
const CLOSED_STAGES = [2, 3, 4];

function statusOf(lot: Lot): { label: string; tone: "sold" | "ended" | "cancelled" } {
  const a = lot.auction;
  if (lot.stage === 4) return { label: "Cancelled", tone: "cancelled" };
  if (lot.stage === 3) return isZero(a.winner) ? { label: "Closed, no sale", tone: "ended" } : { label: "Sold", tone: "sold" };
  return { label: "Ended, awaiting settlement", tone: "ended" };
}

function ClosedCard({ lot, meta }: { lot: Lot; meta?: LotMeta }) {
  const { auction: a } = lot;
  const s = statusOf(lot);
  const hasWinner = !isZero(a.winner);
  return (
    <Link href={`/auctions/${lot.id}`} className="live-card closed-card">
      <div className="live-img">
        {meta?.image ? <img src={meta.image} alt="" /> : <span className="serif">Lot {String(lot.id)}</span>}
        <span className={`live-flag closed ${s.tone}`}>{s.label}</span>
      </div>
      <div className="live-body">
        <span className="lot-title">{meta?.title ?? `Lot ${lot.id}`}</span>
        {meta?.category && <span className="small muted">{meta.category}</span>}
        <dl className="live-facts">
          <dt>Reserve</dt>
          <dd>{qor(a.reservePrice)}</dd>
          {hasWinner && lot.stage >= 2 && lot.stage !== 4 && (
            <>
              <dt>Winning bid</dt>
              <dd>{qor(a.winningBid)}</dd>
              <dt>Winner</dt>
              <dd>{shortQor(a.winner)}</dd>
            </>
          )}
          {!hasWinner && lot.stage !== 4 && (
            <>
              <dt>Result</dt>
              <dd>No bid met the reserve</dd>
            </>
          )}
          <dt>Sealed bids</dt>
          <dd>{String(a.bidCount)}</dd>
          <dt>Seller</dt>
          <dd>{shortQor(a.seller)}</dd>
        </dl>
        <span className="btn small ghost live-cta">View lot</span>
      </div>
    </Link>
  );
}

export default function ClosedPage() {
  const [lots, setLots] = useState<Lot[]>();
  const [meta, setMeta] = useState<Map<string, LotMeta>>(new Map());
  const [error, setError] = useState<string>();

  const load = useCallback(() => {
    loadRecentLots(60)
      .then((r) => {
        setLots(r.lots as Lot[]);
        setMeta(r.meta);
        setError(undefined);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load lots."));
  }, []);

  useEffect(() => {
    if (!ADDRESSES.auction) return;
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  if (!ADDRESSES.auction) return <div className="note" role="alert">The auction contract address is not configured.</div>;
  if (error && !lots) return <div className="note" role="alert">{error}</div>;
  if (!lots) return <p className="muted page-title">Loading closed lots…</p>;

  const closed = lots.filter((l) => CLOSED_STAGES.includes(l.stage)).sort((x, y) => Number(y.id - x.id));

  return (
    <div>
      <div className="page-title">
        <h1>Closed lots</h1>
        <p className="muted">
          Lots whose bidding and reveal windows have ended: sold, awaiting settlement, closed without a sale, or
          cancelled. Looking for something you can bid on? See <Link href="/live">live auctions</Link>.
        </p>
      </div>

      {closed.length === 0 ? (
        <div className="panel" style={{ marginTop: 16 }}>
          <strong>No lots have closed yet.</strong>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            Finished lots will appear here. Meanwhile, see <Link href="/live">live auctions</Link> or{" "}
            <Link href="/auctions">all lots</Link>.
          </p>
        </div>
      ) : (
        <div className="live-grid">
          {closed.map((l) => (
            <ClosedCard key={String(l.id)} lot={l} meta={meta.get(String(l.id))} />
          ))}
        </div>
      )}
    </div>
  );
}
