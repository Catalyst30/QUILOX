"use client";

import { useEffect, useState } from "react";
import { fetchEvmWindow, fetchPqKeyStatus } from "@qorechain/qoresign/network";
import type { Address } from "viem";
import { REST_URL } from "./config";
import { toQorAddress } from "./qorAddress";

export type PqStatus = { registered: boolean; live: boolean } | "error" | undefined;

/** Polls QoreChain every 30s for the account's ML-DSA-87 key and EVM authorization window. */
export function usePqStatus(account?: Address): PqStatus {
  const [status, setStatus] = useState<PqStatus>();

  useEffect(() => {
    setStatus(undefined);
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

  return status;
}
