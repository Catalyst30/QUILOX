import { parseAbi } from "viem";

const guard = [
  "function pause()",
  "function unpause()",
  "function pausedUntil() view returns (uint256)",
  "function nonces(address) view returns (uint256)",
  "function intentMessage(string action, address account, uint256 subject, uint256 amount) view returns (bytes)",
  "error NoProvenPqcKey(address account)",
  "error BadPqcSignature()",
  "error IsPaused(uint256 until)",
  "error NotFound()", "error BadParams()", "error WrongPhase()", "error NotAllowed()",
  "error ExceedsHardCap()", "error BelowMinimum()", "error NotRequested()", "error DelayNotElapsed()",
  "error MilestoneNotReady()", "error AlreadyReleased()", "error AlreadyClaimed()", "error AlreadyRevealed()",
  "error AlreadyWithdrawn()", "error BadEscrowState()", "error BadReveal()", "error BidAboveDeposit()",
  "error DepositTooLow(uint256 required)", "error HasBids()", "error LockTooLong()", "error NoBid()",
  "error NoSuchLock()", "error NotOwner()", "error NotRefundable()", "error NothingToClaim()",
  "error NothingToWithdraw()", "error StillLocked(uint256 unlockTime)", "error TimeoutNotReached()",
  "error TransferFailed()", "error UnlockTimeInPast()", "error ZeroValue()", "error NotGuardian()",
  "error PauseCooldown(uint256 allowedAfter)", "error Reentrancy()",
] as const;

const ledger = [
  "function pending(address) view returns (uint256)",
  "function withdraw()",
  "function withdrawWithProof(bytes sig)",
] as const;

export const vaultAbi = parseAbi([
  ...guard,
  "struct Lock { uint128 amount; uint64 unlockTime; bool withdrawn; }",
  "function deposit(uint256 unlockTime) payable returns (uint256)",
  "function withdraw(uint256 lockId)",
  "function withdrawWithProof(uint256 lockId, bytes sig)",
  "function lockCount(address owner) view returns (uint256)",
  "function getLock(address owner, uint256 lockId) view returns (Lock)",
  "event Deposited(address indexed owner, uint256 indexed lockId, uint256 amount, uint256 unlockTime)",
]);

export const auctionAbi = parseAbi([
  ...guard,
  ...ledger,
  "struct Auction { address seller; address escrowAgent; address nft; uint64 bidEnd; uint64 revealEnd; uint64 deliveryWindow; uint64 releaseAt; uint16 noRevealPenaltyBps; bool finalized; bool cancelled; uint8 escrow; uint256 tokenId; uint256 reservePrice; bytes32 assetHash; address winner; uint256 winningBid; uint256 bidCount; }",
  "struct Bid { bytes32 commitment; bytes32 sealedRef; uint256 deposit; uint256 amount; bool revealed; bool claimed; }",
  "struct CreateParams { uint256 reservePrice; uint64 bidEnd; uint64 revealEnd; address escrowAgent; uint64 deliveryWindow; uint16 noRevealPenaltyBps; address nft; uint256 tokenId; bytes32 assetHash; string metadataURI; }",
  "function auctionCount() view returns (uint256)",
  "function createAuction(CreateParams p) returns (uint256)",
  "function cancel(uint256 id)",
  "function placeBid(uint256 id, bytes32 commitment, bytes32 sealedRef) payable",
  "function revealBid(uint256 id, uint256 amount, bytes32 salt) payable",
  "function commitmentOf(uint256 id, address bidder, uint256 amount, bytes32 salt) view returns (bytes32)",
  "function finalize(uint256 id)",
  "function claimRefund(uint256 id)",
  "function confirmDelivery(uint256 id)",
  "function claimProceeds(uint256 id)",
  "function openDispute(uint256 id)",
  "function resolveDispute(uint256 id, bool toSeller)",
  "function stage(uint256 id) view returns (uint8)",
  "function getAuction(uint256 id) view returns (Auction)",
  "function getBid(uint256 id, address bidder) view returns (Bid)",
  "event AuctionCreated(uint256 indexed id, address indexed seller, uint256 reservePrice, uint64 bidEnd, uint64 revealEnd, address escrowAgent, address nft, uint256 tokenId, bytes32 assetHash, string metadataURI)",
]);

export const fundraiseAbi = parseAbi([
  ...guard,
  ...ledger,
  "struct Round { address creator; address approver; uint64 deadline; uint64 releaseDelay; bool allowlistOn; bool finalized; bool success; bool halted; uint256 softCap; uint256 hardCap; uint256 minContribution; uint256 raised; uint256 released; uint256 refundPool; bytes32 dossierHash; }",
  "struct Milestone { uint16 bps; uint64 unlockTime; bool released; }",
  "struct CreateParams { uint256 softCap; uint256 hardCap; uint256 minContribution; uint64 deadline; uint64 releaseDelay; address approver; bool allowlistOn; bytes32 dossierHash; string metadataURI; uint16[] milestoneBps; uint64[] milestoneUnlock; }",
  "function roundCount() view returns (uint256)",
  "function createRound(CreateParams p) returns (uint256)",
  "function invest(uint256 id) payable",
  "function finalize(uint256 id)",
  "function requestRelease(uint256 id, uint256 index)",
  "function approveRelease(uint256 id, uint256 index, bytes sig)",
  "function rejectRelease(uint256 id, uint256 index)",
  "function halt(uint256 id)",
  "function haltOnApproverTimeout(uint256 id, uint256 index)",
  "function claimRefund(uint256 id)",
  "function setAllowed(uint256 id, address[] accounts, bool value)",
  "function state(uint256 id) view returns (uint8)",
  "function getRound(uint256 id) view returns (Round)",
  "function milestoneCount(uint256 id) view returns (uint256)",
  "function getMilestone(uint256 id, uint256 index) view returns (Milestone)",
  "function contributions(uint256 id, address investor) view returns (uint256)",
  "function releaseRequestedAt(uint256 id, uint256 index) view returns (uint64)",
  "event RoundCreated(uint256 indexed id, address indexed creator, address indexed approver, uint256 softCap, uint256 hardCap, uint64 deadline, bytes32 dossierHash, string metadataURI)",
]);

export const registryAbi = parseAbi([
  "function publishKemKey(bytes encapsulationKey)",
  "function kemKeyOf(address account) view returns (bytes)",
  "function register(bytes32 contextKey, bytes32 ciphertextHash, uint8 kind, string uri, address[] recipients, string[] envelopeURIs) returns (uint256)",
  "function grantAccess(uint256 id, address recipient, string envelopeURI)",
  "function revokeAccess(uint256 id, address recipient)",
  "function hasAccess(uint256 id, address account) view returns (bool)",
  "event RecordRegistered(uint256 indexed id, address indexed owner, bytes32 indexed contextKey, uint8 kind, bytes32 ciphertextHash, string uri)",
  "event AccessGranted(uint256 indexed id, address indexed recipient, string envelopeURI)",
]);
