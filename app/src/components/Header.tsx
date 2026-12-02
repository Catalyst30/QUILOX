"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@/lib/wallet";
import { shortQor } from "@/lib/format";
import { toQorAddress } from "@/lib/qorAddress";
import SealMark from "./SealMark";
import WindowBadge from "./WindowBadge";

const links = [
  { href: "/", label: "Home" },
  { href: "/live", label: "Live auctions" },
  { href: "/closed", label: "Closed lots" },
  { href: "/create", label: "Sell a lot" },
  { href: "/fundraise", label: "Raise" },
  { href: "/vault", label: "Vault & payouts" },
  { href: "/data", label: "Documents" },
  { href: "/guide", label: "Guide" },
];

export default function Header() {
  const path = usePathname();
  const { account, connect, connecting, error } = useWallet();
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand">
          <SealMark size={28} />
          Quilox
        </Link>
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        {account ? (
          <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <WindowBadge />
            <span className="small" title={`${toQorAddress(account)}\n${account}`}>{shortQor(account)}</span>
          </span>
        ) : (
          <button className="btn small" onClick={connect} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect QoreX"}
          </button>
        )}
      </div>
      {error && !account && (
        <div className="wrap">
          <div className="note" role="alert" style={{ marginTop: 8 }}>{error}</div>
        </div>
      )}
    </header>
  );
}
