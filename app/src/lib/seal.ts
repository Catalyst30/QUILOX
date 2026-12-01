// Client-side sealing: ML-KEM-1024 (FIPS 203) key encapsulation + HKDF-SHA256 + AES-256-GCM.
//
// A random 256-bit data key encrypts the payload. For every recipient the data key is wrapped under a
// fresh ML-KEM-1024 shared secret, so only the holder of that recipient's decapsulation key can open it.
// Nothing here leaves the browser unencrypted. To use QoreChain's own QoreSeal tooling instead, replace
// `sealBytes` / `openBundle` and keep the SealedBundle JSON shape (or bump `v`).
import { ml_kem1024 } from "@noble/post-quantum/ml-kem.js";

const enc = new TextEncoder();
const bs = (u: Uint8Array) => u as unknown as BufferSource;

export const ALG = "ML-KEM-1024+HKDF-SHA256+AES-256-GCM" as const;

export type Envelope = { recipient: string; kemCt: string; wrapIv: string; wrappedKey: string };
export type SealedBundle = {
  v: 1;
  alg: typeof ALG;
  name: string;
  mime: string;
  iv: string;
  ct: string;
  envelopes: Envelope[];
};
export type Recipient = { address: string; kemPublicKey: Uint8Array };

export function toB64(u: Uint8Array): string {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function wrapKey(shared: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", bs(shared), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: bs(new Uint8Array(32)), info: bs(enc.encode("quilox/key-wrap/v1")) },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function generateKemKeys() {
  const { publicKey, secretKey } = ml_kem1024.keygen();
  return { publicKey, secretKey };
}

export async function sealBytes(
  data: Uint8Array,
  meta: { name: string; mime: string },
  recipients: Recipient[],
): Promise<SealedBundle> {
  if (recipients.length === 0) throw new Error("Add at least one recipient.");
  const dataKeyRaw = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const dataKey = await crypto.subtle.importKey("raw", bs(dataKeyRaw), "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: bs(iv) }, dataKey, bs(data)));

  const envelopes: Envelope[] = [];
  for (const r of recipients) {
    const { cipherText, sharedSecret } = ml_kem1024.encapsulate(r.kemPublicKey);
    const wk = await wrapKey(sharedSecret);
    const wrapIv = crypto.getRandomValues(new Uint8Array(12));
    const wrapped = new Uint8Array(
      await crypto.subtle.encrypt({ name: "AES-GCM", iv: bs(wrapIv) }, wk, bs(dataKeyRaw)),
    );
    envelopes.push({
      recipient: r.address.toLowerCase(),
      kemCt: toB64(cipherText),
      wrapIv: toB64(wrapIv),
      wrappedKey: toB64(wrapped),
    });
  }
  return { v: 1, alg: ALG, name: meta.name, mime: meta.mime, iv: toB64(iv), ct: toB64(ct), envelopes };
}

export async function openBundle(bundle: SealedBundle, myAddress: string, kemSecretKey: Uint8Array) {
  if (bundle.v !== 1 || bundle.alg !== ALG) throw new Error("Unsupported bundle format.");
  const env = bundle.envelopes.find((e) => e.recipient === myAddress.toLowerCase());
  if (!env) throw new Error("This bundle has no key envelope for your address.");
  const shared = ml_kem1024.decapsulate(fromB64(env.kemCt), kemSecretKey);
  const wk = await wrapKey(shared);
  const dataKeyRaw = new Uint8Array(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: bs(fromB64(env.wrapIv)) }, wk, bs(fromB64(env.wrappedKey))),
  );
  const dataKey = await crypto.subtle.importKey("raw", bs(dataKeyRaw), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bs(fromB64(bundle.iv)) }, dataKey, bs(fromB64(bundle.ct)));
  return new Uint8Array(plain);
}

export async function sha256Hex(data: Uint8Array): Promise<`0x${string}`> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bs(data)));
  return `0x${Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}
