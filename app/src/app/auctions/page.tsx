"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ADDRESSES } from "@/lib/config";
import { qor, shortQor } from "@/lib/format";
import { loadRecentLots, STAGES, type AuctionData, type LotMeta } from "@/lib/listings";

type Lot = { id: bigint; auction: AuctionData; stage: number };

export default function AuctionsPage() {
  const [lots, setLots] = useState<Lot[]>();
  const [meta, setMeta] = useState<Map<string, LotMeta>>(new Map());
  const [error, setError] = useState<string>();

  useEffect(() => {
    loadRecentLots()
      .then((r) => {
        setLots(r.lots as Lot[]);
        setMeta(r.meta);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load lots."));
  }, []);

  if (!ADDRESSES.auction) return <div className="note" role="alert">The auction contract address is not configured.</div>;
  if (error) return <div className="note" role="alert">{error}</div>;
  if (!lots) return <p className="muted page-title">Loading lots…</p>;

  return (
    <div>
      <div className="page-title">
        <h1>All lots</h1>
        <p className="muted">Newest first. Every sale on this page is a real lot on QoreChain.</p>
      </div>
      {lots.length === 0 ? (
        <p className="muted">No lots have been listed yet. <Link href="/create">List the first one</Link>.</p>
      ) : (
        <div className="lots">
          {lots.map((l) => (
            <Link key={String(l.id)} href={`/auctions/${l.id}`} className="lot">
              <span className="lot-no">{meta.get(String(l.id))?.image ? <img src={meta.get(String(l.id))!.image} alt="" style={{ width: 56, height: 56, objectFit: "cover", display: "block" }} /> : String(l.id)}</span>
              <span>
                <span className="lot-title">{meta.get(String(l.id))?.title ?? `Lot ${l.id}`}</span>
                <br />
                <span className="small muted">
                  Reserve {qor(l.auction.reservePrice)} · seller {shortQor(l.auction.seller)}
                </span>
              </span>
              <span className="stage">{STAGES[l.stage] ?? "Unknown"}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
