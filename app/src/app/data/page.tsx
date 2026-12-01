"use client";

import { useEffect, useState } from "react";
import { getAddress, isAddress, keccak256, encodeAbiParameters, type Address } from "viem";
import TxNote from "@/components/TxNote";
import { registryAbi } from "@/lib/abis";
import { publicClient } from "@/lib/clients";
import { ADDRESSES, need } from "@/lib/config";
import { createKemKeys, exportKemKeys, importKemKeys, loadKemKeys } from "@/lib/keys";
import { openBundle, sealBytes, sha256Hex, type Recipient, type SealedBundle } from "@/lib/seal";
import { putBytes } from "@/lib/storage";
import { useTx } from "@/lib/tx";
import { useWallet } from "@/lib/wallet";

const KINDS = ["Provenance", "Appraisal", "KYC", "Condition report", "Legal contract", "Other"];

function download(name: string, data: BlobPart, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Documents() {
  const { account } = useWallet();
  const { state, send, busy } = useTx();
  const [hasKeys, setHasKeys] = useState(false);
  const [file, setFile] = useState<File>();
  const [recipients, setRecipients] = useState("");
  const [kind, setKind] = useState(0);
  const [auctionId, setAuctionId] = useState("");
  const [uri, setUri] = useState("");
  const [msg, setMsg] = useState<string>();
  const [bundleText, setBundleText] = useState("");

  useEffect(() => { if (account) setHasKeys(!!loadKemKeys(account)); }, [account]);

  async function publishKey() {
    if (!account) return;
    const keys = loadKemKeys(account) ?? createKemKeys(account);
    setHasKeys(true);
    await send({ address: need(ADDRESSES.registry, "Registry"), abi: registryAbi, functionName: "publishKemKey", args: [toHexBytes(keys.publicKey)], done: "Encryption key published. People can now seal documents to you." });
  }

  async function sealAndRegister() {
    if (!account || !file) return;
    setMsg(undefined);
    const registry = need(ADDRESSES.registry, "Registry");
    const addrs = Array.from(new Set([account, ...recipients.split(/[\s,]+/).filter(Boolean)].map((a) => {
      if (!isAddress(a)) throw new Error(`"${a}" is not a valid address.`);
      return getAddress(a);
    })));
    const list: Recipient[] = [];
    for (const address of addrs) {
      const raw = (await publicClient.readContract({ address: registry, abi: registryAbi, functionName: "kemKeyOf", args: [address] })) as `0x${string}`;
      if (raw === "0x") throw new Error(`${address} has not published an encryption key yet.`);
      list.push({ address, kemPublicKey: Uint8Array.from(raw.slice(2).match(/../g)!.map((h) => parseInt(h, 16))) });
    }
    const bundle = await sealBytes(new Uint8Array(await file.arrayBuffer()), { name: file.name, mime: file.type || "application/octet-stream" }, list);
    const bytes = new TextEncoder().encode(JSON.stringify(bundle));
    const hash = await sha256Hex(bytes);
    const remote = await putBytes(bytes, "application/json");
    const finalUri = uri.trim() || remote || `offline:${hash}`;
    if (finalUri.startsWith("offline:")) {
      download(`${file.name}.quilox.json`, bytes, "application/json");
      setMsg("No storage endpoint is configured, so the sealed bundle was downloaded. Host it anywhere, or send it directly to your recipients.");
    }
    const context = auctionId && ADDRESSES.auction
      ? keccak256(encodeAbiParameters([{ type: "string" }, { type: "address" }, { type: "uint256" }], ["auction", ADDRESSES.auction, BigInt(auctionId)]))
      : (`0x${"0".repeat(64)}` as `0x${string}`);
    await send({
      address: registry, abi: registryAbi, functionName: "register",
      args: [context, hash, kind, finalUri, addrs, addrs.map((a) => `${finalUri}#${a.toLowerCase()}`)],
      done: "Document sealed and registered.",
    });
  }

  async function open() {
    if (!account) return;
    setMsg(undefined);
    const keys = loadKemKeys(account);
    if (!keys) throw new Error("No encryption key for this account in this browser. Import your key backup first.");
    const bundle = JSON.parse(bundleText) as SealedBundle;
    const plain = await openBundle(bundle, account, keys.secretKey);
    download(bundle.name, plain as unknown as BlobPart, bundle.mime);
    setMsg(`Decrypted ${bundle.name}.`);
  }

  const wrap = (fn: () => Promise<void>) => () => fn().catch((e: unknown) => setMsg(e instanceof Error ? e.message : "Something went wrong."));

  if (!account) return <div className="page-title"><h1>Documents</h1><p className="muted">Connect a wallet to seal or open documents.</p></div>;

  return (
    <>
      <div className="page-title"><h1>Documents</h1>
        <p className="muted">Encrypt provenance, appraisals, KYC and contracts in your browser, then share them with specific addresses. The chain stores only a hash and who holds a key. Even a future quantum computer reading the stored ciphertext cannot open it.</p></div>
      <div className="layout" style={{ paddingTop: 16 }}>
        <section>
          <div className="panel">
            <h3>Seal and share</h3>
            <div className="field"><label htmlFor="f">File</label><input id="f" type="file" onChange={(e) => setFile(e.target.files?.[0])} /></div>
            <div className="field"><label htmlFor="r">Recipient addresses</label><textarea id="r" value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder="One address per line. You are always included." /><p className="hint">Each recipient must have published an encryption key.</p></div>
            <div className="row">
              <div className="field"><label htmlFor="k">Type</label><select id="k" value={kind} onChange={(e) => setKind(Number(e.target.value))}>{KINDS.map((k, i) => <option key={k} value={i}>{k}</option>)}</select></div>
              <div className="field"><label htmlFor="a">Linked auction id (optional)</label><input id="a" inputMode="numeric" value={auctionId} onChange={(e) => setAuctionId(e.target.value)} /></div>
            </div>
            <div className="field"><label htmlFor="u">Storage link (optional)</label><input id="u" value={uri} onChange={(e) => setUri(e.target.value)} placeholder="ipfs://…" /></div>
            <button className="btn" disabled={busy || !file} onClick={wrap(sealAndRegister)}>Seal and register</button>
          </div>
          <div className="panel">
            <h3>Open a document</h3>
            <div className="field"><label htmlFor="b">Sealed bundle (JSON)</label><textarea id="b" value={bundleText} onChange={(e) => setBundleText(e.target.value)} /></div>
            <input type="file" accept="application/json,.json" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setBundleText(await f.text()); }} />
            <p><button className="btn" disabled={!bundleText} onClick={wrap(open)}>Decrypt and download</button></p>
          </div>
          {msg && <div className="note" role="status">{msg}</div>}
          <TxNote state={state} />
        </section>
        <aside>
          <div className="panel">
            <h3>Your encryption key</h3>
            <p className="small muted">An ML-KEM-1024 key pair is created in this browser. Publish the public half so others can seal documents to you. Back up the private half: if it is lost, documents sealed to you cannot be recovered.</p>
            <p><button className="btn" disabled={busy} onClick={wrap(publishKey)}>{hasKeys ? "Publish my key" : "Create and publish key"}</button></p>
            {hasKeys && (
              <>
                <button className="btn ghost small" onClick={() => { const j = exportKemKeys(account); if (j) download("quilox-key-backup.json", j, "application/json"); }}>Download key backup</button>
                <p className="hint">Keep the backup offline. Anyone holding it can read your documents.</p>
              </>
            )}
            <div className="field" style={{ marginTop: 12 }}>
              <label htmlFor="imp">Restore from backup</label>
              <input id="imp" type="file" accept="application/json,.json" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { importKemKeys(account, await f.text()); setHasKeys(true); setMsg("Key restored."); } }} />
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

function toHexBytes(u: Uint8Array): `0x${string}` {
  return `0x${Array.from(u, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}
