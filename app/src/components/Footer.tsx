import Link from "next/link";
import SealMark from "./SealMark";

const X_URL = "https://x.com/Quilox_onchain";
const GITHUB_URL = "https://github.com/Catalyst30/QUILOX";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap foot-grid">
        <div>
          <Link href="/" className="foot-brand">
            <SealMark size={26} />
            Quilox
          </Link>
          <p className="small" style={{ marginTop: 12 }}>
            Sealed-bid auctions for real-world assets, protected by post-quantum cryptography.
          </p>
        </div>
        <div>
          <h4>Market</h4>
          <Link href="/">Home</Link>
          <Link href="/create">Sell a lot</Link>
          <Link href="/fundraise">Raise capital</Link>
        </div>
        <div>
          <h4>Account</h4>
          <Link href="/vault">Vault &amp; payouts</Link>
          <Link href="/data">Documents</Link>
        </div>
        <div>
          <h4>Network</h4>
          <span className="small">QoreChain Diana testnet</span>
          <a href={X_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 8 }}>
            X (@Quilox_onchain)
          </a>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </div>
      </div>
      <div className="foot-base">
        <div className="wrap" style={{ padding: 0 }}>
          © {new Date().getFullYear()} Quilox. Quilox runs on QoreChain Diana testnet. Nothing here has real economic value yet.
        </div>
      </div>
    </footer>
  );
}
