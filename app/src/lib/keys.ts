"use client";

import { generateKemKeys, fromB64, toB64 } from "./seal";

// The ML-KEM-1024 decapsulation key is held in this browser's localStorage. That is convenient for a
// testnet MVP and NOT how a production wallet should hold it: swap this module for QoreX / QoreSeal key
// custody before handling real KYC or provenance material. Losing the key means losing access.
const k = (a: string) => `quilox:kem:${a.toLowerCase()}`;

export type KemKeys = { publicKey: Uint8Array; secretKey: Uint8Array };

export function loadKemKeys(address: string): KemKeys | null {
  const raw = localStorage.getItem(k(address));
  if (!raw) return null;
  const j = JSON.parse(raw) as { pub: string; sec: string };
  return { publicKey: fromB64(j.pub), secretKey: fromB64(j.sec) };
}

export function createKemKeys(address: string): KemKeys {
  const keys = generateKemKeys();
  localStorage.setItem(k(address), JSON.stringify({ pub: toB64(keys.publicKey), sec: toB64(keys.secretKey) }));
  return keys;
}

export function exportKemKeys(address: string): string | null {
  return localStorage.getItem(k(address));
}

export function importKemKeys(address: string, json: string) {
  const j = JSON.parse(json) as { pub?: string; sec?: string };
  if (!j.pub || !j.sec) throw new Error("That file is not a Quilox key backup.");
  localStorage.setItem(k(address), JSON.stringify(j));
}
