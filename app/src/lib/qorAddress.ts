import { bech32 } from "bech32";
import type { Address } from "viem";

/**
 * QoreChain unified accounts: one eth_secp256k1 key is one 20-byte identity shown as 0x… (EVM) and qor1…
 * (Native). The qor1 form is the same 20 bytes in bech32 with prefix "qor".
 */
export function toQorAddress(evm: Address): string {
  const bytes = Uint8Array.from(evm.slice(2).match(/../g)!.map((h) => parseInt(h, 16)));
  return bech32.encode("qor", bech32.toWords(bytes));
}
