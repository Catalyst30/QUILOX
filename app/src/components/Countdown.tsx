"use client";

import { useEffect, useState } from "react";
import { duration } from "@/lib/format";

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export default function Countdown({ to, prefix = "" }: { to: bigint; prefix?: string }) {
  const now = useNow();
  const left = Number(to) - now;
  return <span>{left > 0 ? `${prefix}${duration(left)}` : "ended"}</span>;
}
