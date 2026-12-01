'use client';

import Link from 'next/link';
import SealMark from '@/components/SealMark';
import WindowBadge from '@/components/WindowBadge';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 selection:bg-rose-500 selection:text-white overflow-hidden font-sans">
      {/* Background Ambient Glows & Grid */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[500px] bg-gradient-to-b from-rose-600/15 via-indigo-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-24 pb-20 flex flex-col lg:flex-row items-center justify-between gap-16">
        <div className="max-w-2xl z-10">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold uppercase tracking-wider mb-6 backdrop-blur-xl shadow-lg shadow-rose-950/50">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            Secured by QoreChain Diana Testnet
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight mb-6 bg-gradient-to-br from-white via-slate-100 to-slate-400 bg-clip-text text-transparent leading-[1.1] font-serif">
            Bid in private.<br />
            <span className="bg-gradient-to-r from-rose-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
              Settle in public.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 mb-10 leading-relaxed font-normal">
            Quilox runs post-quantum encrypted sealed-bid auctions for paintings, classic cars, watches, and NFTs. Your bid stays hidden until the reveal, your funds sit in a vault only your post-quantum key can open, and paperwork is encrypted so only you can read it.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link 
              href="/create" 
              className="px-7 py-4 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 text-white font-semibold shadow-xl shadow-rose-600/25 hover:from-rose-500 hover:to-rose-600 transition-all transform hover:-translate-y-0.5"
            >
              See it in action
            </Link>
            <Link 
              href="/fundraise" 
              className="px-7 py-4 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-200 font-semibold hover:bg-slate-800 hover:border-slate-700 hover:text-white transition-all backdrop-blur-xl"
            >
              Raise capital
            </Link>
            <Link 
              href="/vault" 
              className="px-7 py-4 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-200 font-semibold hover:bg-slate-800 hover:border-slate-700 hover:text-white transition-all backdrop-blur-xl"
            >
              Read the docs
            </Link>
          </div>
        </div>

        {/* Interactive Vault Card */}
        <div className="relative w-full lg:w-auto flex justify-center z-10">
          <div className="absolute -inset-1.5 bg-gradient-to-r from-rose-600 to-indigo-600 rounded-3xl blur-2xl opacity-40 animate-pulse" />
          <div className="relative w-full max-w-md p-8 rounded-2xl bg-slate-900/90 border border-slate-800/80 backdrop-blur-2xl shadow-2xl flex flex-col items-center">
            <div className="w-32 h-32 text-rose-500 mb-6 drop-shadow-[0_12px_24px_rgba(244,63,94,0.35)] animate-bounce duration-1000 flex items-center justify-center">
              <SealMark />
            </div>
            <div className="w-full space-y-4 pt-2">
              <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-3">
                <span className="font-medium">PQC Encryption</span>
                <span className="text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">ML-DSA-87 Active</span>
              </div>
              <WindowBadge />
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step How It Works Section */}
      <section className="border-t border-slate-900 bg-slate-950/70 backdrop-blur-2xl py-28 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-16">
            <span className="text-rose-400 text-xs font-mono uppercase tracking-widest block mb-2">00 // What it does</span>
            <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white font-serif">
              Sell one item. Get its real price.
            </h2>
            <p className="text-slate-400 text-lg mt-3 max-w-2xl">
              List anything you only have one of: a painting, a signed card, a piece of DAO treasury. People bid without seeing each other's offers. The highest bid wins and pays, everyone else gets refunded automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800/80 relative group hover:border-rose-500/50 transition-all">
              <div className="text-rose-500 font-mono text-xl font-bold mb-4">01</div>
              <h3 className="text-xl font-semibold mb-3 text-white">List it</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Set continuous-price and a deadline. Take a couple of minutes to deploy your trustless auction lot.
              </p>
            </div>
            <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800/80 relative group hover:border-indigo-500/50 transition-all">
              <div className="text-indigo-500 font-mono text-xl font-bold mb-4">02</div>
              <h3 className="text-xl font-semibold mb-3 text-white">People bid privately</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                No sniper bots, no front-running. All bidders stay hidden until the auction ends and reveal initiates.
              </p>
            </div>
            <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800/80 relative group hover:border-emerald-500/50 transition-all">
              <div className="text-emerald-500 font-mono text-xl font-bold mb-4">03</div>
              <h3 className="text-xl font-semibold mb-3 text-white">Highest bid wins</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                The winner pays, you get gossiped, everyone else is refunded automatically by smart contracts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The Problem Manifesto Section */}
      <section className="border-t border-slate-900 bg-slate-950 py-28 relative">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <span className="text-rose-400 text-xs font-mono uppercase tracking-widest block mb-4">04 // The Problem</span>
          <h2 className="text-3xl sm:text-5xl font-serif font-bold text-white mb-8 leading-tight">
            On a public blockchain, a bid is never private. The instant it lands, bots read it and front-run you.
          </h2>
          <p className="text-slate-400 text-lg leading-relaxed mb-12">
            Rivals see your ceiling before you've finished typing it. What should be an auction becomes a leak, one bid at a time. Quilox fixes this at the cryptographic protocol layer using post-quantum secure signatures and zero-knowledge commitments.
          </p>
        </div>
      </section>

      {/* Who It's For Section */}
      <section className="border-t border-slate-900 bg-slate-900/30 py-28">
        <div className="max-w-7xl mx-auto px-6">
          <span className="text-rose-400 text-xs font-mono uppercase tracking-widest block mb-4">05 // Who it's for</span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-12">
            One item, one winner
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 rounded-2xl bg-slate-900/80 border border-slate-800">
              <h3 className="text-2xl font-bold mb-4 text-white">Art & Collectibles</h3>
              <p className="text-slate-400 leading-relaxed">
                Anything with exactly one buyer at the end: a piece of art, a rare card, a limited-run item, a vintage watch. All bidders bid without seeing each other's offers. The winner and price are the only things anyone ever sees.
              </p>
            </div>
            <div className="p-8 rounded-2xl bg-slate-900/80 border border-slate-800">
              <h3 className="text-2xl font-bold mb-4 text-white">DAO Treasury Sales</h3>
              <p className="text-slate-400 leading-relaxed">
                Liquidate DAO-owned assets or tokens without slippage or public panic. Sealed-bid rounds let syndicates submit confidential offers while treasury managers retain full custody control.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Lots Preview Section */}
      <section className="border-t border-slate-900 bg-slate-950 py-28">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between mb-12">
          <div>
            <span className="text-rose-400 text-xs font-mono uppercase tracking-widest block mb-2">06 // Live Market</span>
            <h2 className="text-3xl font-serif font-bold text-white">Active Sealed Lots</h2>
          </div>
          <Link href="/auctions" className="text-rose-400 hover:text-rose-300 text-sm font-semibold inline-flex items-center gap-1">
            View all lots &rarr;
          </Link>
        </div>
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { id: '0001', name: 'Genesis Vault #001', reserve: '50 USDC', status: 'Sealed' },
            { id: '0002', name: 'Quantum Key Lot #002', reserve: '100 USDC', status: 'Sealed' },
            { id: '0003', name: 'RWA Art Masterpiece', reserve: '250 USDC', status: 'Sealed' },
            { id: '0004', name: 'Classic Chronograph #07', reserve: '500 USDC', status: 'Sealed' }
          ].map((lot) => (
            <Link key={lot.id} href={`/auctions/${lot.id}`} className="group p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-rose-500/50 transition-all">
              <div className="flex justify-between items-center mb-4 text-xs text-slate-500 font-mono">
                <span>Lot #{lot.id}</span>
                <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">{lot.status}</span>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-rose-400 transition-colors">{lot.name}</h3>
              <p className="text-xs text-slate-400 mb-4">Minimum Reserve: <span className="text-slate-200 font-medium">{lot.reserve}</span></p>
              <div className="text-xs text-rose-400 font-medium flex items-center gap-1">
                Place sealed bid &rarr;
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Developer SDK Snippet Section */}
      <section className="border-t border-slate-900 bg-slate-900/40 py-28">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-rose-400 text-xs font-mono uppercase tracking-widest block mb-2">07 // The SDK</span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-6">
              A super simple SDK for PQC auctions
            </h2>
            <p className="text-slate-400 leading-relaxed mb-6">
              Integrate sealed-bid auctions and PQC vault mechanics directly into your own decentralized apps using our lightweight TypeScript SDK.
            </p>
            <Link href="/vault" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition-all">
              Read SDK Docs &rarr;
            </Link>
          </div>
          <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto shadow-2xl">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-800 text-slate-500">
              <span className="w-3 h-3 rounded-full bg-rose-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="ml-2">sdk-example.ts</span>
            </div>
            <pre className="text-rose-300">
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
        </div>
      </section>

      {/* Roadmap & Status Footer Section */}
      <section className="border-t border-slate-900 bg-slate-950 py-20 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-4">
            The preview is over. Alpha is next.
          </h2>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed">
            The protocol works end-to-end on devnet. Alpha is where it gets used, broken, and hardened before mainnet.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live on QoreChain Diana Testnet[cite: 8]
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-10 text-center text-xs text-slate-500 bg-slate-950">
        <p>Quilox runs on QoreChain Diana testnet. Nothing here has real economic value yet.[cite: 8]</p>
      </footer>
    </main>
  );
}
