import { STORAGE_ENDPOINT } from "./config";

/**
 * Where listing metadata and encrypted bundles live. Default: small JSON goes in a `data:` URI so the app
 * works with zero infrastructure. Set NEXT_PUBLIC_STORAGE_ENDPOINT to a pinning proxy (POST body -> { uri })
 * for IPFS / Arweave / QoreChain DA. Replace this one file to change backends.
 */
export async function putBytes(body: Uint8Array, contentType: string): Promise<string | null> {
  if (!STORAGE_ENDPOINT) return null;
  const res = await fetch(STORAGE_ENDPOINT, {
    method: "POST",
    headers: { "content-type": contentType },
    body: body as unknown as BodyInit,
  });
  if (!res.ok) throw new Error(`Storage endpoint returned ${res.status}.`);
  const j = (await res.json()) as { uri?: string };
  if (!j.uri) throw new Error("Storage endpoint did not return a uri.");
  return j.uri;
}

export async function putJson(value: unknown): Promise<string> {
  const text = JSON.stringify(value);
  const bytes = new TextEncoder().encode(text);
  const remote = await putBytes(bytes, "application/json");
  if (remote) return remote;
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:application/json;base64,${btoa(bin)}`;
}

export function gatewayUrl(uri: string): string {
  if (uri.startsWith("ipfs://")) return `https://ipfs.io/ipfs/${uri.slice(7)}`;
  if (uri.startsWith("ar://")) return `https://arweave.net/${uri.slice(5)}`;
  return uri;
}

export async function getText(uri: string): Promise<string> {
  if (uri.startsWith("data:")) {
    const [head, data] = uri.split(",", 2);
    if (head.includes(";base64")) {
      const bin = atob(data);
      return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    }
    return decodeURIComponent(data);
  }
  const res = await fetch(gatewayUrl(uri));
  if (!res.ok) throw new Error(`Could not fetch ${uri} (${res.status}).`);
  return res.text();
}

export async function getJson<T>(uri: string): Promise<T> {
  return JSON.parse(await getText(uri)) as T;
}
