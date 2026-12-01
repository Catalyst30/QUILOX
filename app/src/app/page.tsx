'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import SealMark from '@/components/SealMark';
import WindowBadge from '@/components/WindowBadge';

const rotatingWords = [
  'see your bid',
  'front-run you',
  'copy your price',
  'snipe the close',
  'leak your ceiling',
] as const;

function RotatingWord() {
  const [index, setIndex] = useState(0);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHide(true);
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % rotatingWords.length);
        setHide(false);
      }, 180);
    }, 1600);
    return () => window.clearInterval(timer);
  }, []);
  return <span className={`rot${hide ? ' hide' : ''}`}>{rotatingWords[index]}</span>;
}

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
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
    <div
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
      className={`reveal${shown ? ' shown' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

const lots = [
  { id: '0001', name: 'Genesis Vault #001', reserve: '50 USDC', status: 'Sealed' },
  { id: '0002', name: 'Quantum Key Lot #002', reserve: '100 USDC', status: 'Sealed' },
  { id: '0003', name: 'RWA Art Masterpiece', reserve: '250 USDC', status: 'Sealed' },
  { id: '0004', name: 'Classic Chronograph #07', reserve: '500 USDC', status: 'Sealed' },
];

export default function Home() {
  return (
    <div className="home">
      {/* Hero */}
      <section className="hx">
        <div className="hx-inner">
          <div className="badge accent rise">
            Secured by QoreChain Diana Testnet
          </div>

          <h1 className="rise" style={{ animationDelay: '80ms' }}>Quilox</h1>

          <p className="tag rise" style={{ animationDelay: '160ms' }}>
            Bid in private. <em>Settle in public.</em>
          </p>

          <p className="lead rise" style={{ animationDelay: '240ms' }}>
            Quilox runs post-quantum encrypted sealed-bid auctions for paintings, classic cars, watches, and NFTs. Your bid stays hidden until the reveal, your funds sit in a vault only your post-quantum key can open, and paperwork is encrypted so only you can read it.
            <br />
            Nobody can <RotatingWord />.
          </p>

          <div className="cta rise" style={{ animationDelay: '320ms' }}>
            <Link href="/create" className="btn lg">See it in action</Link>
            <Link href="/fundraise" className="btn ghost lg">Raise capital</Link>
            <Link href="/vault" className="btn ghost lg">Read the docs</Link>
          </div>

          <div className="status-strip rise" style={{ animationDelay: '400ms' }}>
            <SealMark size={28} />
            <span className="label">PQC Encryption</span>
            <span className="badge ok">ML-DSA-87 Active</span>
            <WindowBadge />
          </div>
        </div>
        <div className="scroll-cue">Scroll</div>
      </section>

      {/* What it does */}
      <section className="sec">
        <div className="inner">
          <Reveal>
            <span className="eyebrow">00 // What it does</span>
            <h2 className="sec-title">Sell one item. Get its real price.</h2>
            <p className="sec-lead">
              List anything you only have one of: a painting, a signed card, a piece of DAO treasury. People bid without seeing each other's offers. The highest bid wins and pays, everyone else gets refunded automatically.
            </p>
          </Reveal>

          <Reveal>
            <div className="cards">
              <div className="cardx">
                <div className="num">01</div>
                <h3>List it</h3>
                <p>Set continuous-price and a deadline. Take a couple of minutes to deploy your trustless auction lot.</p>
              </div>
              <div className="cardx">
                <div className="num">02</div>
                <h3>People bid privately</h3>
                <p>No sniper bots, no front-running. All bidders stay hidden until the auction ends and reveal initiates.</p>
              </div>
              <div className="cardx">
                <div className="num">03</div>
                <h3>Highest bid wins</h3>
                <p>The winner pays, you get gossiped, everyone else is refunded automatically by smart contracts.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* The problem */}
      <section className="sec alt">
        <div className="inner">
          <Reveal className="manifesto">
            <span className="eyebrow">04 // The Problem</span>
            <h2 className="sec-title">
              On a public blockchain, a bid is never private. The instant it lands, bots read it and front-run you.
            </h2>
            <p>
              Rivals see your ceiling before you've finished typing it. What should be an auction becomes a leak, one bid at a time. Quilox fixes this at the cryptographic protocol layer using post-quantum secure signatures and zero-knowledge commitments.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Who it's for */}
      <section className="sec">
        <div className="inner">
          <Reveal>
            <span className="eyebrow">05 // Who it's for</span>
            <h2 className="sec-title">One item, one winner</h2>
          </Reveal>
          <Reveal>
            <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
              <div className="cardx">
                <h3 style={{ fontSize: '1.5rem', marginTop: 0 }}>Art &amp; Collectibles</h3>
                <p>
                  Anything with exactly one buyer at the end: a piece of art, a rare card, a limited-run item, a vintage watch. All bidders bid without seeing each other's offers. The winner and price are the only things anyone ever sees.
                </p>
              </div>
              <div className="cardx">
                <h3 style={{ fontSize: '1.5rem', marginTop: 0 }}>DAO Treasury Sales</h3>
                <p>
                  Liquidate DAO-owned assets or tokens without slippage or public panic. Sealed-bid rounds let syndicates submit confidential offers while treasury managers retain full custody control.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Active lots */}
      <section className="sec alt">
        <div className="inner">
          <Reveal>
            <div className="sec-head">
              <div>
                <span className="eyebrow">06 // Live Market</span>
                <h2 className="sec-title" style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)' }}>Active Sealed Lots</h2>
              </div>
              <Link href="/auctions" className="link-arrow">View all lots &rarr;</Link>
            </div>
          </Reveal>
          <Reveal>
            <div className="lot-cards">
              {lots.map((lot) => (
                <Link key={lot.id} href={`/auctions/${lot.id}`} className="lot-card">
                  <div className="top">
                    <span>Lot #{lot.id}</span>
                    <span className="badge ok">{lot.status}</span>
                  </div>
                  <h3>{lot.name}</h3>
                  <div className="reserve">
                    <span>Minimum reserve</span>
                    <strong>{lot.reserve}</strong>
                  </div>
                  <div className="go">Place sealed bid &rarr;</div>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* SDK */}
      <section className="sec">
        <div className="inner">
          <div className="two-col">
            <Reveal>
              <span className="eyebrow">07 // The SDK</span>
              <h2 className="sec-title" style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)' }}>
                A super simple SDK for PQC auctions
              </h2>
              <p className="sec-lead">
                Integrate sealed-bid auctions and PQC vault mechanics directly into your own decentralized apps using our lightweight TypeScript SDK.
              </p>
              <Link href="/vault" className="btn ghost" style={{ marginTop: 16 }}>Read SDK Docs &rarr;</Link>
            </Reveal>
            <Reveal delay={100}>
              <div className="code">
                <div className="bar">
                  <span className="dot" style={{ background: '#ff5f56' }} />
                  <span className="dot" style={{ background: '#ffbd2e' }} />
                  <span className="dot" style={{ background: '#27c93f' }} />
                  <span style={{ marginLeft: 8 }}>sdk-example.ts</span>
                </div>
                <pre>
{`import { createAuction, placeBid } from '@quilox/sdk';

// Initialize PQC sealed auction
const auction = await createAuction({
  assetId: "RWA-PAINTING-01",
  reservePrice: parseUnits("50", 6),
  durationSecs: 86400,
});

await placeBid({
  auctionId: auction.id,
  sealedAmount: encryptedBidHash,
});`}
                </pre>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Status */}
      <section className="sec alt">
        <div className="inner">
          <Reveal className="center">
            <h2 className="sec-title" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', maxWidth: '22ch' }}>
              The preview is over. Alpha is next.
            </h2>
            <p className="sec-lead" style={{ fontSize: '1rem' }}>
              The protocol works end-to-end on devnet. Alpha is where it gets used, broken, and hardened before mainnet.
            </p>
            <span className="badge ok" style={{ marginTop: 8 }}>
              <span className="pulse-dot dot" />
              Live on QoreChain Diana Testnet
            </span>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
