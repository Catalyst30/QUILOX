"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Countdown from "@/components/Countdown";
import { ADDRESSES } from "@/lib/config";
import { qor, shortQor } from "@/lib/format";
import { loadRecentLots, type AuctionData, type LotMeta } from "@/lib/listings";

type Lot = { id: bigint; auction: AuctionData; stage: number };

const BIDDING_OPEN = 0;
const REVEAL_PHASE = 1;

function LiveCard({ lot, meta, cta }: { lot: Lot; meta?: LotMeta; cta: string }) {
  const { auction: a } = lot;
  const reveal = lot.stage === REVEAL_PHASE;
  return (
    <Link href={`/auctions/${lot.id}`} className="live-card">
      <div className="live-img">
        {meta?.image ? <img src={meta.image} alt="" /> : <span className="serif">Lot {String(lot.id)}</span>}
        <span className={`live-flag${reveal ? " reveal" : ""}`}>
          <span className="pulse-dot" /> {reveal ? "Reveal open" : "Live"}
        </span>
      </div>
      <div className="live-body">
        <span className="lot-title">{meta?.title ?? `Lot ${lot.id}`}</span>
        {meta?.category && <span className="small muted">{meta.category}</span>}
        <dl className="live-facts">
          <dt>Reserve</dt>
          <dd>{qor(a.reservePrice)}</dd>
          <dt>{reveal ? "Reveal ends in" : "Bidding ends in"}</dt>
          <dd className="live-time">
            <Countdown to={reveal ? a.revealEnd : a.bidEnd} />
          </dd>
          <dt>Sealed bids</dt>
          <dd>{String(a.bidCount)}</dd>
          <dt>Seller</dt>
          <dd>{shortQor(a.seller)}</dd>
        </dl>
        <span className="btn small live-cta">{cta}</span>
      </div>
    </Link>
  );
}

export default function LivePage() {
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
    const t = setInterval(load, 30000); // pick up new lots and stage changes without a reload
    return () => clearInterval(t);
  }, [load]);

  if (!ADDRESSES.auction) return <div className="note" role="alert">The auction contract address is not configured.</div>;
  if (error && !lots) return <div className="note" role="alert">{error}</div>;
  if (!lots) return <p className="muted page-title">Loading live auctions…</p>;

  const bidding = lots.filter((l) => l.stage === BIDDING_OPEN).sort((x, y) => Number(x.auction.bidEnd - y.auction.bidEnd));
  const reveal = lots.filter((l) => l.stage === REVEAL_PHASE).sort((x, y) => Number(x.auction.revealEnd - y.auction.revealEnd));

  return (
    <div>
      <div className="page-title">
        <h1>
          <span className="pulse-dot" style={{ marginRight: 12, verticalAlign: "middle" }} />
          Live auctions
        </h1>
        <p className="muted">
          Lots open for sealed bids right now. Pick one to place your bid. Amounts stay hidden until the reveal window.
          This page refreshes by itself every 30 seconds.
        </p>
      </div>

      {bidding.length === 0 ? (
        <div className="panel" style={{ marginTop: 16 }}>
          <strong>No lots are open for bidding right now.</strong>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            Check back soon, <Link href="/create">list a lot</Link> yourself, or browse <Link href="/auctions">all lots</Link>.
          </p>
        </div>
      ) : (
        <div className="live-grid">
          {bidding.map((l) => (
            <LiveCard key={String(l.id)} lot={l} meta={meta.get(String(l.id))} cta="Place a sealed bid" />
          ))}
        </div>
      )}

      {reveal.length > 0 && (
        <>
          <h2 style={{ marginTop: 48 }}>Reveal phase</h2>
          <p className="muted small">
            Bidding has closed on these lots. If you bid, open the lot and reveal your bid before the timer ends, or you
            forfeit a penalty.
          </p>
          <div className="live-grid">
            {reveal.map((l) => (
              <LiveCard key={String(l.id)} lot={l} meta={meta.get(String(l.id))} cta="Reveal your bid" />
            ))}
          </div>
        </>
      )}

      <p className="muted small" style={{ marginTop: 32 }}>
        Looking for finished or cancelled sales? See <Link href="/closed">closed lots</Link> or <Link href="/auctions">all lots</Link>.
      </p>
    </div>
  );
}
