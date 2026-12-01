'use client';

import Link from 'next/link';
import SealMark from '@/components/SealMark';
import WindowBadge from '@/components/WindowBadge';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 selection:bg-rose-500 selection:text-white overflow-hidden relative">
      {/* Background Glows & Grids */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-b from-rose-600/15 via-indigo-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-24 pb-20 flex flex-col lg:flex-row items-center justify-between gap-16">
        <div className="max-w-2xl z-10">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold uppercase tracking-wider mb-6 backdrop-blur-xl shadow-lg shadow-rose-950/50">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            Secured by QoreChain Diana Testnet
          </div>
          
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight mb-6 bg-gradient-to-br from-white via-slate-100 to-slate-400 bg-clip-text text-transparent leading-[1.1]">
            Bid in private.<br />
            <span className="bg-gradient-to-r from-rose-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
              Settle in public.
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-300 mb-10 leading-relaxed font-normal">
            Quilox orchestrates post-quantum encrypted sealed-bid auctions and secure fundraising vaults for high-value real-world assets. Your bids stay locked and confidential until the cryptographic reveal.
          </p>
          
          <div className="flex flex-wrap items-center gap-4">
            <Link 
              href="/create" 
              className="px-7 py-4 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 text-white font-semibold shadow-xl shadow-rose-600/25 hover:from-rose-500 hover:to-rose-600 hover:shadow-rose-600/40 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0"
            >
              List an Asset
            </Link>
            <Link 
              href="/fundraise" 
              className="px-7 py-4 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-200 font-semibold hover:bg-slate-800 hover:border-slate-700 hover:text-white transition-all duration-200 backdrop-blur-xl shadow-xl"
            >
              Raise Capital
            </Link>
          </div>
        </div>

        {/* 3D Glassmorphism Showcase Card */}
        <div className="relative w-full lg:w-auto flex justify-center z-10">
          <div className="absolute -inset-1.5 bg-gradient-to-r from-rose-600 to-indigo-600 rounded-3xl blur-2xl opacity-40 animate-pulse" />
          <div className="relative w-full max-w-md p-8 rounded-2xl bg-slate-900/90 border border-slate-800/80 backdrop-blur-2xl shadow-2xl flex flex-col items-center">
            <div className="w-32 h-32 text-rose-500 mb-6 drop-shadow-[0_12px_24px_rgba(244,63,94,0.35)] animate-bounce duration-1000 flex items-center justify-center">
              <SealMark />
            </div>
            <div className="w-full space-y-4 pt-2">
              <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-3">
                <span className="font-medium">Cryptography Standard</span>
                <span className="text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">ML-DSA-87 Active</span>
              </div>
              <WindowBadge />
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid Section */}
      <section className="relative border-t border-slate-900 bg-slate-950/70 backdrop-blur-2xl py-28">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 text-white">
              Next-Gen PQC Architecture
            </h2>
            <p className="text-slate-400 text-lg">
              Explore the core pillars powering Quilox's decentralized security and high-stakes privacy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="group relative p-8 rounded-2xl bg-slate-900/50 border border-slate-800/80 hover:border-rose-500/50 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-rose-950/30">
              <div className="absolute inset-0 bg-gradient-to-b from-rose-500/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              <div className="w-14 h-14 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 text-2xl mb-6 group-hover:scale-110 transition-transform shadow-inner">
                🔒
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">Sealed-Bid Auctions</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                Commit hashed secret bids safely on-chain. Capital remains locked in secure vault architecture until the synchronized reveal phase.
              </p>
              <Link href="/auctions" className="text-sm font-semibold text-rose-400 hover:text-rose-300 inline-flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                Explore active lots &rarr;
              </Link>
            </div>

            {/* Card 2 */}
            <div className="group relative p-8 rounded-2xl bg-slate-900/50 border border-slate-800/80 hover:border-indigo-500/50 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-950/30">
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              <div className="w-14 h-14 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 text-2xl mb-6 group-hover:scale-110 transition-transform shadow-inner">
                🏛️
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">Private Fundraising</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                Raise capital seamlessly with milestone-based fund releases, dynamic soft/hard caps, and strict PQC-signed allowlists.
              </p>
              <Link href="/fundraise" className="text-sm font-semibold text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                View vaults &rarr;
              </Link>
            </div>

            {/* Card 3 */}
            <div className="group relative p-8 rounded-2xl bg-slate-900/50 border border-slate-800/80 hover:border-emerald-500/50 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-emerald-950/30">
              <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              <div className="w-14 h-14 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 text-2xl mb-6 group-hover:scale-110 transition-transform shadow-inner">
                🛡️
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">Encrypted Registry</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                Store and share sensitive real-world asset paperwork encrypted securely via ML-KEM-1024. Only authorized counterparties gain access.
              </p>
              <Link href="/data" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                Check documents &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-10 text-center text-xs text-slate-500 bg-slate-950">
        <p>Quilox runs on QoreChain Diana testnet. Nothing here has real economic value yet.</p>
      </footer>
    </main>
  );
}
