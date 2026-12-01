import { formatEther, parseEther, type Address } from "viem";

export const qor = (v: bigint, digits = 4) => {
  const s = formatEther(v);
  const [i, f = ""] = s.split(".");
  const frac = f.slice(0, digits).replace(/0+$/, "");
  return `${i}${frac ? "." + frac : ""} QOR`;
};

export const toWei = (s: string) => parseEther(s.trim() || "0");
export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const isZero = (a: Address) => /^0x0{40}$/i.test(a);

export function when(ts: bigint | number) {
  const d = new Date(Number(ts) * 1000);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function duration(secs: number) {
  if (secs <= 0) return "0s";
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}

/** Turn contract / wallet errors into something a person can act on. */
export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("NoProvenPqcKey")) return "This account has no registered ML-DSA-87 key. Register one in QoreX first.";
  if (msg.includes("BadPqcSignature")) return "The post-quantum signature did not verify.";
  if (msg.includes("IsPaused")) return "The guardian has paused this action. It resumes automatically within 7 days.";
  if (msg.includes("User rejected") || msg.includes("denied")) return "You cancelled the request in your wallet.";
  if (/window/i.test(msg) && /(authori|admit|refus)/i.test(msg))
    return "QoreChain refused the transaction. Open a post-quantum EVM authorization window for this account, then try again.";
  const short = msg.split("\n")[0];
  return short.length > 220 ? short.slice(0, 220) + "…" : short;
}
