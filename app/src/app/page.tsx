"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SealMark from "@/components/SealMark";
import Countdown from "@/components/Countdown";
import { loadRecentLots, STAGES, type AuctionData, type LotMeta } from "@/lib/listings";
import { qor } from "@/lib/format";

type Lot = { id: bigint; auction: AuctionData; stage: number };

export default function Home() {
  const [lots, setLots] = useState<Lot[]>();
  const [meta, setMeta] = useState<Map<string, LotMeta>>(new Map());
  const [error, setError] = useState<string>();

  useEffect(() => {
    loadRecentLots()
      .then((r) => {
        setLots(r.lots);
        setMeta(r.meta);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load lots."));
  }, []);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Bid in private. Settle in public.</h1>
          <p className="lead">
            Quilox runs sealed-bid auctions for paintings, classic cars, watches and jewelry. Your bid stays
            hidden until the reveal, your funds sit in a vault only your post-quantum key can open, and the
            paperwork is encrypted so only the people you choose can read it.
          </p>
          <p>
            <Link className="btn" href="/create">Sell a lot</Link>{" "}
            <Link className="btn ghost" href="/fundraise">Raise capital</Link>
          </p>
        </div>
        <div className="hero-seal">
          <SealMark size={220} label="Quilox wax seal" />
        </div>
      </section>

      <section aria-labelledby="lots-h">
        <h2 id="lots-h">Current lots</h2>
        {error && <div className="note" role="alert">{error}</div>}
        {!lots && !error && <p className="muted">Loading lots…</p>}
        {lots && lots.length === 0 && (
          <p className="muted">No lots yet. <Link href="/create">List the first one.</Link></p>
        )}
        {lots && lots.length > 0 && (
          <div className="lots">
            {lots.map(({ id, auction, stage }) => {
              const m = meta.get(String(id));
              const live = stage <= 1;
              return (
                <Link key={String(id)} href={`/auctions/${id}`} className="lot">
                  <span className="lot-no">{String(id)}</span>
                  <span>
                    <span className="lot-title">{m?.title ?? `Lot ${id}`}</span>
                    <br />
                    <span className="muted small">
                      {m?.category ?? "Real-world asset"} · reserve {qor(auction.reservePrice)} · {String(auction.bidCount)} sealed bid{auction.bidCount === 1n ? "" : "s"}
                    </span>
                  </span>
                  <span className="lot-side">
                    <span className={`stage ${live ? "live" : stage === 3 ? "done" : ""}`}>{STAGES[stage]}</span>
                    <br />
                    <span className="muted small">
                      {stage === 0 && <Countdown to={auction.bidEnd} prefix="closes in " />}
                      {stage === 1 && <Countdown to={auction.revealEnd} prefix="reveal ends in " />}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
