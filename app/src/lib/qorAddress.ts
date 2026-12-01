import { bech32 } from "bech32";
import { getAddress, isAddress, type Address } from "viem";

/**
 * QoreChain unified accounts: one eth_secp256k1 key is one 20-byte identity shown as 0x… (EVM) and qor1…
 * (Native). The qor1 form is the same 20 bytes in bech32 with prefix "qor".
 */
export function toQorAddress(evm: Address): string {
  const bytes = Uint8Array.from(evm.slice(2).match(/../g)!.map((h) => parseInt(h, 16)));
  return bech32.encode("qor", bech32.toWords(bytes));
}

/** Accepts a qor1… or 0x… address (any capitalization) and returns the 0x form the contracts use. */
export function parseAccount(input: string): Address {
  const s = input.trim();
  if (/^qor1/i.test(s)) {
    let decoded;
    try {
      decoded = bech32.decode(s.toLowerCase());
    } catch {
      throw new Error("That qor1… address isn't valid. Copy it again in full.");
    }
    const bytes = bech32.fromWords(decoded.words);
    if (decoded.prefix !== "qor" || bytes.length !== 20) throw new Error("That is not a QoreChain account address.");
    return getAddress("0x" + bytes.map((b) => b.toString(16).padStart(2, "0")).join(""));
  }
  if (isAddress(s, { strict: false })) return getAddress(s.toLowerCase());
  throw new Error("Enter an address that starts with qor1… or 0x…");
}
