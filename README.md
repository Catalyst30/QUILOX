# Quilox

Quantum-safe sealed-bid auctions, private fundraising and encrypted document sharing for real-world
assets (paintings, classic cars, jewelry, watches and their NFT certificates), built on **QoreChain**.
The product plan is in `docs/RWA_Sealed_Marketplace_Plan.docx`.

> **Status: testnet MVP, unaudited, and not yet compiled or run.** The code was written without a
> Solidity compiler or network access. Run the checklist below before deploying anything.

## Where it runs (from the QoreChain SDK docs)

- **Testnet only for now.** The docs state that no EVM precompile is active on mainnet (`qorechain-vladi`,
  EVM chain id 9801), and that the testnet (`qorechain-diana`, EVM chain id 9800) has PQC verify and PQC key
  status active. Quilox depends on both, so deploy it to the testnet and move to mainnet only once the
  precompiles are live there.
- **EVM transactions need an authorization window.** An account with a registered ML-DSA-87 key opens a
  bounded window from the Native lane (`openEvmWindowMsg` in `@qorechain/sdk`). Outside a live window the
  chain refuses its EVM transactions. The header badge shows key and window status using
  `@qorechain/qoresign/network` (`fetchPqKeyStatus`, `fetchEvmWindow`).
- **Mainnet EVM endpoints** if you ever switch: REST `https://api.qore.host`, EVM `https://evm.qore.host`.

## What is in here

| Path | What it is |
|---|---|
| `contracts/Vault.sol` | Time-locked personal vault. Only the owner can withdraw, after unlock, with a proven ML-DSA-87 key; optional per-withdrawal ML-DSA-87 proof. |
| `contracts/SealedAuction.sol` | First-price sealed-bid auctions: commit, reveal, settle, refunds, no-reveal penalty, optional NFT custody, optional delivery escrow with an agent. |
| `contracts/FundraisingVault.sol` | Rounds with soft/hard cap, allowlist, milestone releases that need an ML-DSA-87-signed approver approval, halt and pro-rata refunds. |
| `contracts/EncryptedRegistry.sol` | Index of encrypted documents and published ML-KEM-1024 keys. Chain sees hashes only. |
| `contracts/base/` | `PqcGuard` (key checks, proofs, nonces, guardian circuit breaker), `PayoutLedger` (pull payments). |
| `contracts/libraries/PqcLib.sol` | Fail-closed wrappers for the QoreChain precompiles. |
| `test/`, `script/` | Foundry tests (mock precompiles) and a deploy script. |
| `app/` | Next.js + TypeScript frontend: lots, bidding, reveal, sell, raise, vault, documents. |

## QoreChain features used

| Feature | Where |
|---|---|
| `pqcKeyStatus` precompile `0x…0A02` (registered ML-DSA-87 key, possession proven) | `PqcLib.provenKey`, used by every value-moving function via `onlyProvenKey` |
| `pqcVerify` precompile `0x…0A01`, ML-DSA-87 | `PqcLib.verify`, used by `withdrawWithProof`, `approveRelease` |
| Registered key only (never a caller-supplied key) | `PqcGuard._checkProof` |
| Scoped EVM authorization windows | Chain-enforced. Users open a window before sending transactions (see below) |
| ML-KEM-1024 | `app/src/lib/seal.ts` (client-side sealing of bids and documents) |
| Message signing v1: `pq.signature = ML-DSA-87.Sign(sk, "qorechain-msg-v1|<chain id>|" + data)` | `QuiloxMessage`, `intentMessage()`, `createSignArbitrarySigner` in `pqcSigner.ts` (prefix confirmed against the spec) |
| `@qorechain/qoresign/network` (`fetchPqKeyStatus`, `fetchEvmWindow`) | `WindowBadge` in the header |
| Testnet `qorechain-diana`, EVM chain id 9800 | `app/src/lib/config.ts` |

Precompile ABI used: `pqcVerify(bytes pubkey, bytes signature, bytes message) -> bool` (selector
`0xf52bde0a`) and `pqcKeyStatus(address) -> (bool registered, uint8 algorithmId, bytes pubkey, bool possessionProven)`
(selector `0x850dfe51`). The selectors were checked against the signatures with keccak256.

## Run it

```bash
# contracts
curl -L https://foundry.paradigm.xyz | bash && foundryup
forge install foundry-rs/forge-std --no-commit
forge build
forge test -vv

# deploy to Diana testnet (deployer needs a registered ML-DSA-87 key and an open, unscoped EVM window)
export GUARDIAN=0xYourGuardianAddress
forge script script/Deploy.s.sol --rpc-url https://evm-testnet.qore.host --private-key $DEPLOYER_KEY --broadcast

# app
cd app && cp .env.example .env.local   # paste the four deployed addresses and the deploy block
npm install && npm run dev
```

QoreChain admits an EVM transaction only from an account with a registered ML-DSA-87 key and an open
authorization window. `create-qorechain-dapp` (foundry template) ships a `scripts/window.ts` helper with
`register`, `open` and `status` commands; use it, or QoreX, before sending transactions from the app.

## Verify before you trust it (checklist)

1. **Compile and test**: `forge build && forge test`. Tests use a mock precompile, not real ML-DSA.
2. **Verify the precompile ABI** on your target network with a raw `eth_call` (a registered account for
   `pqcKeyStatus`, a real signature for `pqcVerify`). The precompile reverts on an unknown selector or
   non-canonical ABI input, so any mismatch fails closed.
3. **Signing prefix: confirmed.** `MESSAGE_PREFIX` defaults to `qorechain-msg-v1|qorechain-diana|`, which matches
   the QoreSign "Message signing v1" spec. Change it only for another network.
4. **Wire the wallet signer.** `createSignArbitrarySigner(provider, "qorechain-diana", qorAddress)` in
   `app/src/lib/pqcSigner.ts` follows the spec's `signArbitrary` result (`pq.signature`, base64). Register it with
   `setPqcSigner(...)` once you know how QoreX exposes `signArbitrary` in the browser. Until then the app uses the
   standard key-gated actions and hides the "with proof" buttons.
5. **Sealing: switch to QoreSeal.** `app/src/lib/seal.ts` currently uses `@noble/post-quantum` (FIPS 203) and the
   `EncryptedRegistry` contract to publish encryption keys. QoreChain ships `@qorechain/qoreseal` (ML-KEM-1024 +
   X25519 hybrid envelopes bound to chain and purpose, recipient cards signed with ML-DSA-87) and a native KEM key
   registry (`MsgRegisterKEMKey`, REST `/qorechain/pqc/v1/kem/{address}`). Moving to those is the intended end state:
   replace `seal.ts`, drop `publishKemKey`/`kemKeyOf` from the registry contract, and read recipient keys from chain.
6. **Gas**: ML-DSA-87 signatures are 4627 bytes. Measure `withdrawWithProof` and `approveRelease` on testnet.
7. **Audit** (QCAI, then an external review) before any real value.

## Design decisions worth knowing

- **Auction collateral is public.** The commitment hides the bid, not the deposit. Bidders can lock a round
  number above their bid. Unused collateral is refunded.
- **Bid backups are sealed to the bidder only**, not the seller or auctioneer, so nobody can read bids early.
- **Auction funds live in the auction contract**, not the general `Vault`, so settlement and refunds are
  atomic. `Vault` is a personal savings and escrow-style vault.
- **Guardian pause is time-boxed** (7 days, 3 day cooldown) so a compromised guardian cannot freeze funds forever.
- **Physical delivery**: with an escrow agent, the winning payment is held until the buyer confirms,
  the window lapses, or the agent rules on a dispute. Without one, the seller is paid at settlement.
- **Sybil bidding and shill bids** cannot be prevented on-chain. KYC allowlists exist for fundraising rounds
  only so far; add them to auctions if your lots need them.
- **Lost ML-DSA key means locked funds.** There is no recovery backdoor. Add key rotation or social recovery
  before production.
# QUILOX
