# Quilox

**Sealed-bid auctions, private fundraising and encrypted documents for real-world assets, protected by post-quantum cryptography on QoreChain.**

[![CI](https://github.com/Catalyst30/QUILOX/actions/workflows/ci.yml/badge.svg)](https://github.com/Catalyst30/QUILOX/actions/workflows/ci.yml)

- **Live app:** https://quilox-two.vercel.app
- **Guide (setup checklist and walkthrough):** https://quilox-two.vercel.app/guide
- **Network:** QoreChain Diana testnet (EVM chain ID 9800)
- **Wallet:** QoreX. Quilox accepts only QoreX and ignores every other wallet in the browser.
- **AI usage:** see [AI_USAGE.md](AI_USAGE.md)
- - **X:** [@Quilox_onchain](https://x.com/Quilox_onchain)

<!-- Demo video: paste the link here -->
## Demo video

[![Watch the Quilox demo](https://img.youtube.com/vi/A5hE12omGjc/maxresdefault.jpg)](https://youtu.be/A5hE12omGjc)

▶ [Watch the 2:45 demo on YouTube](https://youtu.be/A5hE12omGjc)

## The problem

| Problem | What Quilox does about it |
|---|---|
| On a public chain every bid is readable the moment it lands, so bots and rivals snipe and front-run it. | Bids are committed as hashes with collateral and opened together in a reveal window. |
| Signatures that guard funds today could be forged by a future quantum computer. | Withdrawals, payouts and milestone approvals can require an ML-DSA-87 signature from a registered, possession-proven key. |
| Winners walk away, and sellers take payment without delivering. | Bidders who never reveal forfeit a penalty to the seller. An optional escrow agent holds payment until the buyer confirms delivery or the window passes. |
| Provenance papers, appraisals and condition reports leak. | Files are sealed in the browser with ML-KEM-1024 to chosen addresses. The chain stores only a hash. |
| Fundraisers can take the money and run. | Milestone releases need a post-quantum-signed approval from an independent approver, and investors can recover the unreleased balance if a round is halted. |

## What you can do in the app

| Page | What it does |
|---|---|
| Home | The problem and the solution, how a sale works, and the latest lots read from the chain. |
| Live auctions | Every open lot with a countdown, its reserve and how many sealed bids it has. |
| Closed lots | Lots that ended, with their status: sold, closed with no sale, cancelled, or awaiting settlement. |
| Lot page | Place a sealed bid, reveal it, settle the sale, and confirm delivery when an escrow agent is set. |
| Sell a lot | List an item with a reserve, bidding and reveal windows, a no-reveal penalty, an optional photo, an optional escrow agent and an optional NFT certificate. |
| Raise | Open a capped round with milestone releases and an independent approver, invest, and approve releases. |
| Vault and payouts | Time-locked deposits, withdrawals with a post-quantum proof, and your claimable payouts and refunds. |
| Documents | Seal a file with ML-KEM-1024 to chosen addresses, publish your encryption key, and decrypt files sent to you. |
| Guide | A walkthrough video and a live checklist that shows whether your wallet, post-quantum key and EVM access window are ready. |

## Contracts

| Contract | Purpose |
|---|---|
| `SealedAuction` | Commit-reveal auctions for one-of-one assets, with reserve price, no-reveal penalty, delivery escrow and optional NFT certificate. |
| `FundraisingVault` | Capped rounds with soft and hard caps, optional allowlist, milestone releases and an independent approver. |
| `Vault` | Time-locked deposits with a guardian pause that is time-boxed and cannot be used to hold funds forever. |
| `EncryptedRegistry` | Public ML-KEM-1024 keys and hashes of sealed documents. |

The web app (`app/`) is Next.js 14 and viem. Sealing, hashing and key handling all happen in the browser.

## Deployed on QoreChain Diana testnet

| Contract | Address |
|---|---|
| Vault | `0x4EC821B9b3DD76362E7DCF748dE5bA13c91B03d2` |
| SealedAuction | `0xba617EdD381CeBBaBa16832699259D172D5B4481` |
| FundraisingVault | `0x983418d134763BF68d62e847450833d6a7044a91` |
| EncryptedRegistry | `0xa0082D669010fE25DE4F2fB512436AD816B1Db4E` |

Deploy block: `11106028`. Explorer: https://explore.qore.network




## Post-quantum protection (Post-Quantum dApp track)

Every action that moves money or approves a release is gated by QoreChain's post-quantum precompiles.

| Layer | Where | What it does |
|---|---|---|
| `PqcLib` | `contracts/libraries/PqcLib.sol` | Wraps the `pqcKeyStatus` and `pqcVerify` precompiles (selector `0xf52bde0a`). Returns false on any anomaly, so a bad call fails closed. |
| `PqcGuard` | `contracts/base/PqcGuard.sol` | `onlyProvenKey` reverts with `NoProvenPqcKey` unless the sender has a registered, possession-proven ML-DSA-87 key. Signed actions revert with `BadPqcSignature` if `pqcVerify` fails. |
| `PayoutLedger` | `contracts/base/PayoutLedger.sol` | Shared payout logic. Inherits `PqcGuard`. |
| `Vault`, `SealedAuction`, `FundraisingVault` | `contracts/` | Withdrawals, payouts and milestone approvals need a proven key, and approvals need an ML-DSA-87 signature. |

Inheritance: `Vault is PqcGuard`. `SealedAuction` and `FundraisingVault` are `PayoutLedger`, which is `PqcGuard`.

`EncryptedRegistry` stores only ML-KEM-1024 public keys and document hashes, so it holds no funds.

### Category requirements

| Requirement | Status |
|---|---|
| Foundry tests | 36 passing (`forge test`). They use a mock for the precompiles. |
| `pqcVerify` | Called through `PqcLib` in `PqcGuard`. Exercised on testnet by a milestone approval signed with the approver's ML-DSA-87 key. |
| Scoped EVM window | Not yet done |
| Two-stage QCAI audit | Stage 1 done: 78/100, Medium, 5 findings. Stage 2 not yet run. |

## Credits

UI inspired by Arcrypt. No Arcrypt code, logo or media is used.


| Check | Status |
## What has been verified

|---|---|
| 36 contract tests (auctions, fundraising, vault, registry). They use a mock for the post-quantum precompiles, and the on-chain checks below exercise the real ones. | Done |
| Contracts deployed to the testnet | Done |
| Real `pqcKeyStatus` precompile on a live chain: listing a lot calls `createAuction`, which is gated by `onlyProvenKey` | Done |
| Sealed bid, reveal, settle and withdraw on the testnet | Done |
| Milestone approval signed with the approver's ML-DSA-87 key, from the app | Done |

## Try it

**Without a wallet (30 seconds):** open the app, browse Live auctions and Closed lots to see real lots read from the chain, and read the Guide.

**With QoreX:** QoreChain only admits an EVM transaction from an account that has a registered ML-DSA-87 key and a live EVM access window. The app shows a banner and a live checklist that tell you which step is missing.

1. In QoreX, open your account and choose **Use Ethereum account (coin 60)**. This gives an account whose `qor1…` and `0x…` addresses are the same identity.
2. Fund it with test QOR.
3. Send one small transfer from it. This registers the ML-DSA-87 key.
4. Open an EVM access window for it in QoreX.
5. Connect on the site. The header badge turns green within about 30 seconds.

A seller and an escrow agent cannot bid on their own lot, and a round's approver must be a different account from its creator, so a full test uses three accounts.

## Run it locally

```bash
# contracts
curl -L https://foundry.paradigm.xyz | bash && foundryup
forge install foundry-rs/forge-std
forge build
forge test -vv

# deploy (deployer needs a registered ML-DSA-87 key and an open EVM window)
export GUARDIAN=0xYourGuardianAddress
forge script script/Deploy.s.sol --rpc-url https://evm-testnet.qore.host --private-key $DEPLOYER_KEY --broadcast

# app
cd app && cp .env.example .env.local   # paste the four addresses and the deploy block
npm install && npm run dev
```

## Design decisions

- **Collateral is public, the bid is not.** The deposit is visible on-chain and the exact amount is hidden until reveal. The deposit must cover the bid.
- **Pull payments.** Money moves through withdrawable balances, never by pushing to arbitrary addresses.
- **The guardian can pause, not seize.** Pauses are time-boxed with a cooldown.
- **Independent approver.** A round's creator can never approve their own payouts.
- **Key-gated by default.** Creating, bidding, investing and withdrawing all require a registered, possession-proven ML-DSA-87 key.
- **Sealed files stay with you.** A sealed document is downloaded for you to send or host, or stored through a storage endpoint if one is configured. Only its hash goes on-chain.

## Scope

- Testnet only and unaudited. Nothing here has real economic value.
- Every account needs its own post-quantum key and EVM access window, which the Guide page and the setup banner walk through.

## Repository layout

| Path | Contents |
|---|---|
| `contracts/` | Solidity contracts and the shared post-quantum guard |
| `test/` | Foundry tests |
| `script/` | Deployment script |
| `app/` | Next.js web app |
| `docs/` | Product plan |
