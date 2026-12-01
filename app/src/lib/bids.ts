"use client";

import { encodePacked, keccak256, type Address, type Hex } from "viem";

// A sealed bid is (amount, salt). The salt is the only thing that lets the bidder open the commitment, so it
// is stored locally the moment the bid is placed. Back it up from the bid panel if you bid from several devices.
export type BidSecret = { amount: string; salt: Hex; deposit: string };

const key = (auction: Address, id: bigint, bidder: Address) =>
  `quilox:bid:${auction.toLowerCase()}:${id}:${bidder.toLowerCase()}`;

export function newSalt(): Hex {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return `0x${Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")}`;
}

export const saveBid = (a: Address, id: bigint, who: Address, s: BidSecret) =>
  localStorage.setItem(key(a, id, who), JSON.stringify(s));

export function loadBid(a: Address, id: bigint, who: Address): BidSecret | null {
  const raw = localStorage.getItem(key(a, id, who));
  return raw ? (JSON.parse(raw) as BidSecret) : null;
}

/** Stable pointer for the sealed backup of a bid secret (hash of the sealed bundle JSON). */
export const sealedRefOf = (bundleJson: string): Hex => keccak256(encodePacked(["string"], [bundleJson]));
