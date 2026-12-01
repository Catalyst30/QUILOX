"use client";

import { useEffect, useState } from "react";
import { fetchEvmWindow, fetchPqKeyStatus } from "@qorechain/qoresign/network";
import { REST_URL } from "@/lib/config";
import { toQorAddress } from "@/lib/qorAddress";
import { useWallet } from "@/lib/wallet";

type Status = { registered: boolean; live: boolean } | "error" | undefined;

/**
 * Shows the two things QoreChain checks before it admits an EVM transaction from this account:
 * a registered ML-DSA-87 key, and a live EVM authorization window. Uses QoreSign's network helpers.
 */
export default function WindowBadge() {
  const { account } = useWallet();
  const [status, setStatus] = useState<Status>();

  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    const address = toQorAddress(account);
    const load = async () => {
      try {
        const [key, win] = await Promise.all([
          fetchPqKeyStatus({ rest: REST_URL, address }),
          fetchEvmWindow({ rest: REST_URL, address }),
        ]);
        if (!cancelled) setStatus({ registered: Boolean(key.registered), live: Boolean(win.live) });
      } catch {
        if (!cancelled) setStatus("error");
      }
    };
    load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [account]);

  if (!account || !status) return null;
  if (status === "error") return <span className="badge" title="Could not reach the QoreChain REST endpoint">PQ status unavailable</span>;

  const ready = status.registered && status.live;
  return (
    <span
      className={`badge ${ready ? "ok" : "warn"}`}
      title={
        ready
          ? "ML-DSA-87 key registered and an EVM authorization window is live."
          : !status.registered
            ? "No ML-DSA-87 key is registered for this account. Register one in QoreX first."
            : "No live EVM authorization window. Open one before sending transactions."
      }
    >
      {status.registered ? "PQ key ✓" : "No PQ key"} · {status.live ? "window live" : "window closed"}
    </span>
  );
}
