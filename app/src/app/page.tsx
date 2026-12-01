'lib/client'
import Link from 'next/link';
import Countdown from '@/components/Countdown';
import SealMark from '@/components/SealMark';
import WindowBadge from '@/components/WindowBadge';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 selection:bg-rose-500 selection:text-white overflow-hidden">
      {/* Background Ambient Glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-20 pb-16 flex flex-col lg:flex-row items-center justify-between gap-12">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium mb-6 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            Secured by QoreChain Diana Testnet
          </div>
          <h1 className="text-5xl lg:text-7xl font-bold tracking-tight mb-6 bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Bid in private.<br />Settle in public.
          </h1>
          <p className="text-lg text-slate-300 mb-8 leading-relaxed">
            Quilox runs post-quantum encrypted sealed-bid auctions for high-value real-world assets (paintings, classic cars, jewelry). Your bids remain completely hidden until reveal phase, secured by ML-DSA-87 keys.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/create" 
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 text-white font-medium shadow-lg shadow-rose-600/20 hover:from-rose-500 hover:to-rose-600 transition-all transform hover:-translate-y-0.5"
            >
              List an Asset
            </Link>
            <Link 
              href="/fundraise" 
              className="px-6 py-3.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-medium hover:bg-slate-800 hover:text-white transition-all transform hover:-translate-y-0.5 backdrop-blur-md"
            >
              Raise Capital
            </Link>
          </div>
        </div>

        {/* 3D Floating Interactive Badge Preview */}
        <div className="relative group perspective-1000">
          <div className="absolute -inset-1 bg-gradient-to-r from-rose-600 to-indigo-600 rounded-2xl blur-xl opacity-30 group-hover:opacity-50 transition duration-1000 group-hover:duration-200 animate-tilt" />
          <div className="relative p-8 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl shadow-2xl flex flex-col items-center transform transition-transform duration-500 hover:scale-[1.02] hover:rotate-1">
            <SealMark <div className="w-32 h-32 text-rose-500 mb-6 drop-shadow-[0_10px_20px_rgba(244,63,94,0.3)] animate-float flex items-center justify-center">
  <SealMark />
</div>
            <div className="w-full space-y-3">
              <div className="flex justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
                <span>PQC Encryption</span>
                <span className="text-emerald-400 font-mono">ML-DSA-87 Active</span>
              </div>
              <WindowBadge />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Feature Showcase Section */}
      <section className="border-t border-slate-900 bg-slate-950/50 backdrop-blur-xl py-24 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Explore Quilox Features</h2>
            <p className="text-slate-400">Scroll through our decentralized, quantum-safe architecture built for high-stakes privacy and secure asset management.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="group relative p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-rose-500/50 transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-6 group-hover:scale-110 transition-transform">
                🔒
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">Sealed-Bid Auctions</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                Commit secret bids hash-locked on-chain. Funds stay secure in a vault until the designated reveal and settlement phase.
              </p>
              <Link href="/auctions" className="text-sm font-medium text-rose-400 hover:text-rose-300 inline-flex items-center gap-1">
                Explore active lots →
              </Link>
            </div>

            {/* Feature 2 */}
            <div className="group relative p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/50 transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-6 group-hover:scale-110 transition-transform">
                🏛️
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">Private Fundraising</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                Raise capital with milestone-based vault releases, soft/hard caps, and allowlist approvals signed via PQC guards.
              </p>
              <Link href="/fundraise" className="text-sm font-medium text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1">
                View vaults →
              </Link>
            </div>

            {/* Feature 3 */}
            <div className="group relative p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-emerald-500/50 transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6 group-hover:scale-110 transition-transform">
                🛡️
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">Encrypted Registry</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                Store and share sensitive real-world asset titles and paperwork encrypted using ML-KEM-1024 keys. Only authorized parties can read them.
              </p>
              <Link href="/data" className="text-sm font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1">
                Check documents →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Info */}
      <footer className="border-t border-slate-900 py-8 text-center text-xs text-slate-500">
        Quilox runs on QoreChain Diana testnet. Nothing here has real value yet.
      </footer>
    </main>
  );
}
