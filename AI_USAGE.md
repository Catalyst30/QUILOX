# AI usage

Quilox was built with AI tools and checked by a human. This file records what the AI did, what the human did, and how the output was verified.

## Tools

- **Claude (Anthropic), through claude.ai:** the main AI tool, used throughout the project.

## What the AI did

- Drafted the Solidity contracts (`SealedAuction`, `FundraisingVault`, `Vault`, `EncryptedRegistry`), the shared post-quantum guard, the Foundry tests and the deployment script.
- Drafted the Next.js app: pages, wallet connection, transaction helpers and the sealing and key code.
- Redesigned the UI and wrote the home page sections, the guide page, the setup banner and the `qor1…` address handling.
- Wrote the README, the CI workflow and the demo script.
- Helped diagnose problems during deployment and testing, such as the CSS build error, the failed deploy caused by an empty balance and an exhausted EVM window, and the contract revert caused by using the creator as approver.

## What the human did

- Chose the product idea, scope, features and design direction, and made the final decision on every change.
- Set up the QoreX accounts and keys, funded them, opened the EVM windows and deployed the contracts to QoreChain Diana testnet.
- Ran the app on the live testnet, listed lots, locked funds, found bugs and reported them, and decided what to fix.
- Configured Vercel and GitHub and pushed every change.

## How AI output was checked

- 36 Foundry tests, run in the repository and in CI on every push.
- TypeScript type-checking and a production build of the app, also in CI.
- A real deployment to QoreChain Diana testnet, then listing lots and locking funds on-chain.
- Review of AI claims against the contracts. An earlier draft of the home page contained statements that did not match the code: a made-up SDK snippet, USDC instead of QOR, "automatic" refunds, and a "DAO treasury sales" feature that does not exist. These were found in review and corrected.

## Known limits of the AI-built code

- The contracts are unaudited and testnet only.
- The tests use a mock for the post-quantum precompiles, so the full signed-approval path has not been exercised end to end on the live testnet.
