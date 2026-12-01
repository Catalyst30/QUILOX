'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import SealMark from '@/components/SealMark';
import WindowBadge from '@/components/WindowBadge';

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

const lots = [
  { id: '0001', name: 'Genesis Vault #001', reserve: '50 QOR' },
  { id: '0002', name: 'Quantum Key Lot #002', reserve: '100 QOR' },
  { id: '0003', name: 'RWA Art Masterpiece', reserve: '250 QOR' },
  { id: '0004', name: 'Classic Chronograph #07', reserve: '500 QOR' },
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
              <Link href="/create" className="btn lg">List a lot</Link>
              <Link href="/fundraise" className="btn ghost lg">Raise capital</Link>
              <Link href="/vault" className="btn ghost lg">Vault &amp; payouts</Link>
            </div>
            <div style={{ marginTop: 24 }}><WindowBadge /></div>
          </div>
          <div className="rise" style={{ animationDelay: '200ms' }}>
            <SealedBidDemo />
          </div>
        </section>
      </div>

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

      {/* Why sealed */}
      <section className="sec alt">
        <div className="inner">
          <Reveal>
            <div className="split">
              <div>
                <span className="kicker">Why sealed</span>
                <h2 className="sec-title">A public bid is a leaked bid.</h2>
              </div>
              <div>
                <p>
                  On an open blockchain, every bid is readable the moment it lands. Bots and rivals can see your ceiling and react before the auction has even started.
                </p>
                <p>
                  Quilox commits to each bid with a hash, so the amount is only revealed after bidding closes. Payouts and releases are protected by post-quantum signatures, so a classical key alone cannot move funds.
                </p>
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
                <span className="kicker">Example lots</span>
                <h2 className="sec-title" style={{ maxWidth: 'none' }}>What a sealed sale looks like</h2>
              </div>
              <Link href="/auctions" className="btn ghost small">View all lots &rarr;</Link>
            </div>
          </Reveal>
          <Reveal>
            <div className="lots">
              {lots.map((lot) => (
                <Link key={lot.id} href={`/auctions/${lot.id}`} className="lot">
                  <span className="lot-no">{lot.id}</span>
                  <span>
                    <span className="lot-title">{lot.name}</span>
                    <br />
                    <span className="small muted">Reserve {lot.reserve}</span>
                  </span>
                  <span className="lot-side"><span className="stage live">Sealed</span></span>
                </Link>
              ))}
            </div>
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
