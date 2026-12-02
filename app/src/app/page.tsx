'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import SealMark from '@/components/SealMark';
import WindowBadge from '@/components/WindowBadge';
import { ADDRESSES } from '@/lib/config';
import { qor, shortQor } from '@/lib/format';
import { loadRecentLots, STAGES, type AuctionData, type LotMeta } from '@/lib/listings';

function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }} className={`reveal${shown ? ' shown' : ''}`}>
      {children}
    </div>
  );
}

/** Interactive demo: the seal splits open when the bid is revealed. Purely illustrative. */
function SealedBidDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="vault-card">
      <div className="seal-stage">
        <SealMark size={150} open={open} label={open ? 'Bid revealed' : 'Bid sealed'} />
      </div>
      <div className="kv">
        <span>Your bid</span>
        <span className="amount">{open ? '412 QOR' : '••••••'}</span>
      </div>
      <div className="kv">
        <span>Stage</span>
        <span className={`badge ${open ? 'warn' : 'ok'}`}>{open ? 'Reveal phase' : 'Sealed'}</span>
      </div>
      <div className="kv">
        <span>Signature</span>
        <span className="badge ok">ML-DSA-87</span>
      </div>
      <button className="btn ghost" onClick={() => setOpen((o) => !o)}>
        {open ? 'Seal it again' : 'Preview the reveal'}
      </button>
      <p className="tiny">Illustration only. Real bids are committed on-chain as hashes.</p>
    </div>
  );
}

type RealLot = { id: bigint; auction: AuctionData; stage: number };

function RecentLots() {
  const [lots, setLots] = useState<RealLot[]>();
  const [meta, setMeta] = useState<Map<string, LotMeta>>(new Map());
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ADDRESSES.auction) return;
    loadRecentLots(4)
      .then((r) => {
        setLots(r.lots as RealLot[]);
        setMeta(r.meta);
      })
      .catch(() => setFailed(true));
  }, []);

  if (!ADDRESSES.auction) return <p className="muted">Contracts aren't connected yet.</p>;
  if (failed) return <p className="muted">Could not load lots right now.</p>;
  if (!lots) return <p className="muted">Loading lots…</p>;
  if (lots.length === 0) return <p className="muted">No lots yet. <Link href="/create">List the first one</Link>.</p>;
  return (
    <div className="lots">
      {lots.map((l) => (
        <Link key={String(l.id)} href={`/auctions/${l.id}`} className="lot">
          <span className="lot-no">{String(l.id)}</span>
          <span>
            <span className="lot-title">{meta.get(String(l.id))?.title ?? `Lot ${l.id}`}</span>
            <br />
            <span className="small muted">Reserve {qor(l.auction.reservePrice)} · seller {shortQor(l.auction.seller)}</span>
          </span>
          <span className="lot-side"><span className="stage live">{STAGES[l.stage] ?? 'Unknown'}</span></span>
        </Link>
      ))}
    </div>
  );
}

const problemSolutions = [
  {
    problem: { title: "Open bids get sniped and front-run", text: "On a public chain every bid is readable the moment it lands. Bots and rivals see your ceiling and react before the auction ends." },
    solution: { title: "Sealed bids, opened together", text: "Bidders commit a hash and lock collateral. Amounts stay hidden until the reveal window, so there is nothing to snipe." },
  },
  {
    problem: { title: "Classical keys won't stay safe", text: "Funds guarded only by today's signatures could be forged by a future quantum computer." },
    solution: { title: "Post-quantum protection", text: "Withdrawals, payouts and milestone approvals can require an ML-DSA-87 signature, and accounts must hold a registered, proven key." },
  },
  {
    problem: { title: "Winners vanish, sellers don't deliver", text: "A bidder can win and walk away, or a seller can take payment and never ship the painting." },
    solution: { title: "Collateral and delivery escrow", text: "Bidders who don't reveal forfeit a penalty to the seller. With an escrow agent, payment is held until the buyer confirms delivery or the window passes." },
  },
  {
    problem: { title: "Provenance papers leak", text: "Appraisals, certificates and condition reports get emailed around in the clear or posted publicly." },
    solution: { title: "Encrypted documents", text: "Files are sealed in your browser with ML-KEM-1024 to the addresses you choose. The chain stores only a hash." },
  },
  {
    problem: { title: "Fundraisers can take the money and run", text: "When one person controls the wallet, backers have no protection if a project stalls or disappears." },
    solution: { title: "Milestone-based releases", text: "Every release needs a post-quantum-signed approval from an independent approver, and backers can recover the unreleased balance if the round is halted." },
  },
];

export default function Home() {
  return (
    <div className="home">
      {/* Hero */}
      <div className="hero-wrap">
        <section className="hero">
          <div>
            <span className="badge ok rise">
              <span className="pulse-dot" /> Live on QoreChain Diana testnet
            </span>
            <h1 className="rise" style={{ animationDelay: '80ms' }}>
              Sealed bids for things you can only <em>sell once.</em>
            </h1>
            <p className="lead rise" style={{ animationDelay: '160ms' }}>
              Quilox is a private auction house for paintings, classic cars, watches and jewelry. Bids are committed in secret and opened together, deposits sit in a vault that needs your post-quantum key, and supporting documents are encrypted to the people you choose.
            </p>
            <div className="cta rise" style={{ animationDelay: '240ms' }}>
              <Link href="/live" className="btn wax lg">Live auctions</Link>
              <Link href="/create" className="btn ghost lg">List a lot</Link>
              <Link href="/fundraise" className="btn ghost lg">Raise capital</Link>
              <Link href="/vault" className="btn ghost lg">Vault &amp; payouts</Link>
              <Link href="/guide" className="btn ghost lg">Watch the guide</Link>
            </div>
            <div style={{ marginTop: 24 }}><WindowBadge /></div>
          </div>
          <div className="rise" style={{ animationDelay: '200ms' }}>
            <SealedBidDemo />
          </div>
        </section>
      </div>

      {/* Problem and solution */}
      <section className="sec">
        <div className="inner">
          <Reveal>
            <div className="ps-head">
              <span className="kicker">The problem and the solution</span>
              <h2 className="sec-title">High-value sales deserve better than open bids and blind trust.</h2>
              <p className="sec-lead">
                Public blockchains show every bid the moment it lands, classical keys won't stay safe forever, and sales that rely on trust still go wrong. Quilox fixes each of these in the contracts themselves.
              </p>
            </div>
          </Reveal>
          <div className="ps-labels" aria-hidden="true">
            <span className="ps-label bad">The problem</span>
            <span />
            <span className="ps-label good">How Quilox solves it</span>
          </div>
          {problemSolutions.map((row, i) => (
            <Reveal key={row.problem.title} delay={i * 60}>
              <div className="ps-row">
                <div className="ps-card bad">
                  <span className="ps-tag">Problem</span>
                  <h3>{row.problem.title}</h3>
                  <p>{row.problem.text}</p>
                </div>
                <div className="ps-arrow" aria-hidden="true">&rarr;</div>
                <div className="ps-card good">
                  <span className="ps-tag">Solution</span>
                  <h3>{row.solution.title}</h3>
                  <p>{row.solution.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
          <Reveal>
            <div className="center" style={{ marginTop: 32 }}>
              <Link href="/create" className="btn lg">Try a sealed auction</Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How a sale works */}
      <section className="sec">
        <div className="inner">
          <Reveal>
            <span className="kicker">How a sale works</span>
            <h2 className="sec-title">Three steps, no one peeking.</h2>
            <p className="sec-lead">
              A seller lists one item with a reserve price. Bidders compete without ever seeing each other's offers, and the contract decides the winner once the bids are opened.
            </p>
          </Reveal>
          <Reveal>
            <div className="steps">
              <div className="step">
                <div className="n">I</div>
                <h3>List</h3>
                <p>Set a reserve, a bidding window and a reveal window. Optionally attach an NFT certificate and a delivery escrow agent.</p>
              </div>
              <div className="step">
                <div className="n">II</div>
                <h3>Commit</h3>
                <p>Bidders lock collateral and submit a hash of their bid. Amounts stay hidden from other bidders, bots and the seller.</p>
              </div>
              <div className="step">
                <div className="n">III</div>
                <h3>Reveal</h3>
                <p>Bids are opened in the reveal window. The highest valid bid at or above the reserve wins, and everyone else can claim their collateral back.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Who it's for */}
      <section className="sec">
        <div className="inner">
          <Reveal>
            <span className="kicker">Who it's for</span>
            <h2 className="sec-title">One item, one winner. Or one round, many backers.</h2>
          </Reveal>
          <Reveal>
            <div className="audience">
              <div className="aud">
                <h3>Collectors and sellers</h3>
                <p>
                  Paintings, classic cars, jewelry, watches and other one-of-one assets. Add delivery escrow so the seller is paid only once the buyer confirms, and keep provenance and appraisals encrypted.
                </p>
                <Link href="/create" className="tag">Sell a lot &rarr;</Link>
              </div>
              <div className="aud">
                <h3>Teams raising capital</h3>
                <p>
                  Open a round with soft and hard caps and milestone-based releases. Every release needs a post-quantum-signed approval from an independent approver, and backers can recover unreleased funds if a round is halted.
                </p>
                <Link href="/fundraise" className="tag">Open a round &rarr;</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Example lots */}
      <section className="sec alt">
        <div className="inner">
          <Reveal>
            <div className="sec-head">
              <div>
                <span className="kicker">Latest lots</span>
                <h2 className="sec-title" style={{ maxWidth: 'none' }}>Open for sealed bids</h2>
              </div>
              <span style={{ display: "flex", gap: 8 }}><Link href="/live" className="btn wax small">Join live auctions</Link><Link href="/auctions" className="btn ghost small">View all lots &rarr;</Link></span>
            </div>
          </Reveal>
          <Reveal>
            <RecentLots />
          </Reveal>
        </div>
      </section>

      {/* Under the hood */}
      <section className="sec">
        <div className="inner">
          <Reveal>
            <span className="kicker">Under the hood</span>
            <h2 className="sec-title">Built for a post-quantum future.</h2>
          </Reveal>
          <Reveal>
            <div className="spec">
              <div><b>Commit-reveal auctions</b><span>Bids are hashed on-chain and opened later, with a penalty for bidders who never reveal.</span></div>
              <div><b>ML-DSA-87 signatures</b><span>Payouts and milestone approvals are signed with a post-quantum key registered on QoreChain.</span></div>
              <div><b>ML-KEM-1024 encryption</b><span>Documents are sealed in your browser to specific addresses. The chain stores only a hash.</span></div>
              <div><b>Milestone escrow</b><span>Fundraising releases need an independent approver and can be halted to protect backers.</span></div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Status */}
      <section className="sec alt">
        <div className="inner">
          <Reveal>
            <div className="center">
              <h2 className="sec-title">Testnet only, for now.</h2>
              <p className="sec-lead" style={{ fontSize: '1rem' }}>
                Quilox runs on the QoreChain Diana testnet. Try it, break it, and tell us what you find. Nothing here has real economic value yet.
              </p>
              <div style={{ marginTop: 24 }}>
                <Link href="/create" className="btn lg">Try a sealed auction</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
