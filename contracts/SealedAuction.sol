// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {PayoutLedger} from "./base/PayoutLedger.sol";
import {IERC721Minimal} from "./interfaces/IERC721Minimal.sol";

/// @title Quilox SealedAuction
/// @notice First-price sealed-bid auctions for real-world assets.
///
/// Bidding   : a bidder posts collateral and a commitment keccak256(chainid, this, auctionId, bidder, amount, salt).
///             The amount is hidden until the reveal phase. (The collateral itself is public, so bidders who
///             want to hide their ceiling should deposit a round number well above their bid.)
/// Reveal    : bidders open their commitment. Highest valid reveal at or above reserve wins.
/// Finalize  : anyone can finalize after the reveal window. Losing bidders claim refunds.
/// Escrow    : with an escrow agent, the winning payment is held until the buyer confirms delivery, the delivery
///             window lapses, or the agent resolves a dispute. Without an agent, the seller is paid at finalize.
///
/// Every payout is a credit in the pull-payment ledger and needs a proven ML-DSA-87 key to withdraw.
contract SealedAuction is PayoutLedger {
    // ------------------------------------------------------------------ errors
    error NotFound();
    error BadParams();
    error WrongPhase();
    error NotAllowed();
    error DepositTooLow(uint256 required);
    error BadReveal();
    error BidAboveDeposit();
    error AlreadyRevealed();
    error NoBid();
    error AlreadyClaimed();
    error BadEscrowState();
    error HasBids();

    // ------------------------------------------------------------------ types
    enum Escrow {
        None,
        Held,
        Disputed,
        Released
    }

    struct Auction {
        address seller;
        address escrowAgent;
        address nft; // address(0) for physical-only lots
        uint64 bidEnd;
        uint64 revealEnd;
        uint64 deliveryWindow;
        uint64 releaseAt;
        uint16 noRevealPenaltyBps;
        bool finalized;
        bool cancelled;
        Escrow escrow;
        uint256 tokenId;
        uint256 reservePrice;
        bytes32 assetHash; // hash of the public asset dossier referenced by metadataURI
        address winner;
        uint256 winningBid;
        uint256 bidCount;
    }

    struct Bid {
        bytes32 commitment;
        bytes32 sealedRef; // hash/pointer of the client-side ML-KEM sealed backup of the bid secret
        uint256 deposit;
        uint256 amount; // set on reveal
        bool revealed;
        bool claimed;
    }

    struct CreateParams {
        uint256 reservePrice;
        uint64 bidEnd;
        uint64 revealEnd;
        address escrowAgent;
        uint64 deliveryWindow;
        uint16 noRevealPenaltyBps;
        address nft;
        uint256 tokenId;
        bytes32 assetHash;
        string metadataURI;
    }

    // --------------------------------------------------------------- constants
    uint256 public constant MIN_BID_WINDOW = 10 minutes;
    uint256 public constant MIN_REVEAL_WINDOW = 10 minutes;
    uint256 public constant MAX_DURATION = 90 days;
    uint256 public constant MAX_PENALTY_BPS = 1000; // 10%
    uint256 public constant MIN_DELIVERY_WINDOW = 1 days;
    uint256 public constant MAX_DELIVERY_WINDOW = 60 days;

    // ----------------------------------------------------------------- storage
    uint256 public auctionCount;
    mapping(uint256 => Auction) private _auctions;
    mapping(uint256 => mapping(address => Bid)) private _bids;

    // ------------------------------------------------------------------ events
    event AuctionCreated(
        uint256 indexed id,
        address indexed seller,
        uint256 reservePrice,
        uint64 bidEnd,
        uint64 revealEnd,
        address escrowAgent,
        address nft,
        uint256 tokenId,
        bytes32 assetHash,
        string metadataURI
    );
    event BidPlaced(uint256 indexed id, address indexed bidder, bytes32 commitment, bytes32 sealedRef, uint256 deposit);
    event BidRevealed(uint256 indexed id, address indexed bidder, uint256 amount);
    event AuctionFinalized(uint256 indexed id, address indexed winner, uint256 winningBid);
    event AuctionCancelled(uint256 indexed id);
    event RefundClaimed(uint256 indexed id, address indexed bidder, uint256 refund, uint256 penalty);
    event DeliveryConfirmed(uint256 indexed id);
    event ProceedsReleased(uint256 indexed id);
    event DisputeOpened(uint256 indexed id);
    event DisputeResolved(uint256 indexed id, bool toSeller);
    event NftTransferFailed(uint256 indexed id, address to);

    constructor(address guardian_, bytes memory prefix_) PayoutLedger(guardian_, prefix_) {}

    // ============================================================= create / cancel

    function createAuction(CreateParams calldata p)
        external
        nonReentrant
        whenNotPaused
        onlyProvenKey
        returns (uint256 id)
    {
        if (p.reservePrice == 0) revert BadParams();
        if (p.bidEnd < block.timestamp + MIN_BID_WINDOW) revert BadParams();
        if (p.revealEnd < uint256(p.bidEnd) + MIN_REVEAL_WINDOW) revert BadParams();
        if (p.revealEnd > block.timestamp + MAX_DURATION) revert BadParams();
        if (p.noRevealPenaltyBps > MAX_PENALTY_BPS) revert BadParams();

        uint64 window = 0;
        if (p.escrowAgent != address(0)) {
            if (p.escrowAgent == msg.sender) revert BadParams();
            if (p.deliveryWindow < MIN_DELIVERY_WINDOW || p.deliveryWindow > MAX_DELIVERY_WINDOW) {
                revert BadParams();
            }
            window = p.deliveryWindow;
        }

        id = ++auctionCount;
        Auction storage a = _auctions[id];
        a.seller = msg.sender;
        a.escrowAgent = p.escrowAgent;
        a.nft = p.nft;
        a.tokenId = p.tokenId;
        a.bidEnd = p.bidEnd;
        a.revealEnd = p.revealEnd;
        a.deliveryWindow = window;
        a.noRevealPenaltyBps = p.noRevealPenaltyBps;
        a.reservePrice = p.reservePrice;
        a.assetHash = p.assetHash;

        if (p.nft != address(0)) {
            IERC721Minimal(p.nft).transferFrom(msg.sender, address(this), p.tokenId);
        }

        emit AuctionCreated(
            id, msg.sender, p.reservePrice, p.bidEnd, p.revealEnd, p.escrowAgent, p.nft, p.tokenId, p.assetHash, p.metadataURI
        );
    }

    /// @notice Seller may cancel only while nobody has committed a bid.
    function cancel(uint256 id) external nonReentrant {
        Auction storage a = _get(id);
        if (msg.sender != a.seller) revert NotAllowed();
        if (a.finalized || a.cancelled) revert WrongPhase();
        if (a.bidCount != 0) revert HasBids();
        a.cancelled = true;
        _returnNft(id, a);
        emit AuctionCancelled(id);
    }

    // ================================================================= bidding

    /// @notice Commit a sealed bid. Calling again before `bidEnd` replaces the commitment and adds collateral.
    function placeBid(uint256 id, bytes32 commitment, bytes32 sealedRef)
        external
        payable
        nonReentrant
        whenNotPaused
        onlyProvenKey
    {
        Auction storage a = _get(id);
        if (a.cancelled || block.timestamp >= a.bidEnd) revert WrongPhase();
        if (msg.sender == a.seller || msg.sender == a.escrowAgent) revert NotAllowed();
        if (commitment == bytes32(0)) revert BadParams();

        Bid storage b = _bids[id][msg.sender];
        if (b.commitment == bytes32(0)) a.bidCount += 1;
        b.commitment = commitment;
        b.sealedRef = sealedRef;
        b.deposit += msg.value;
        if (b.deposit < a.reservePrice) revert DepositTooLow(a.reservePrice);

        emit BidPlaced(id, msg.sender, commitment, sealedRef, b.deposit);
    }

    /// @notice Open a commitment during the reveal window. May top up collateral with msg.value.
    function revealBid(uint256 id, uint256 amount, bytes32 salt) external payable nonReentrant {
        Auction storage a = _get(id);
        if (a.cancelled || block.timestamp < a.bidEnd || block.timestamp >= a.revealEnd) revert WrongPhase();

        Bid storage b = _bids[id][msg.sender];
        if (b.commitment == bytes32(0)) revert NoBid();
        if (b.revealed) revert AlreadyRevealed();
        if (b.commitment != commitmentOf(id, msg.sender, amount, salt)) revert BadReveal();

        b.deposit += msg.value;
        if (amount > b.deposit) revert BidAboveDeposit();

        b.revealed = true;
        b.amount = amount;
        if (amount >= a.reservePrice && amount > a.winningBid) {
            a.winningBid = amount;
            a.winner = msg.sender;
        }
        emit BidRevealed(id, msg.sender, amount);
    }

    /// @notice The commitment a bidder must submit for (amount, salt).
    function commitmentOf(uint256 id, address bidder, uint256 amount, bytes32 salt) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid, address(this), id, bidder, amount, salt));
    }

    // ============================================================== settlement

    function finalize(uint256 id) external nonReentrant {
        Auction storage a = _get(id);
        if (a.cancelled || a.finalized || block.timestamp < a.revealEnd) revert WrongPhase();
        a.finalized = true;

        address winner = a.winner;
        if (winner == address(0)) {
            _returnNft(id, a);
            emit AuctionFinalized(id, address(0), 0);
            return;
        }

        if (a.nft != address(0)) {
            try IERC721Minimal(a.nft).transferFrom(address(this), winner, a.tokenId) {}
            catch {
                emit NftTransferFailed(id, winner);
            }
        }

        if (a.escrowAgent == address(0)) {
            a.escrow = Escrow.Released;
            _credit(a.seller, a.winningBid);
        } else {
            a.escrow = Escrow.Held;
            a.releaseAt = uint64(block.timestamp) + a.deliveryWindow;
        }
        emit AuctionFinalized(id, winner, a.winningBid);
    }

    /// @notice Credit a bidder's refund (and apply the no-reveal penalty if they never opened their bid).
    function claimRefund(uint256 id) external nonReentrant {
        Auction storage a = _get(id);
        if (!a.finalized) revert WrongPhase();
        Bid storage b = _bids[id][msg.sender];
        if (b.commitment == bytes32(0)) revert NoBid();
        if (b.claimed) revert AlreadyClaimed();
        b.claimed = true;

        uint256 refund;
        uint256 penalty;
        if (msg.sender == a.winner) {
            refund = b.deposit - a.winningBid;
        } else if (b.revealed) {
            refund = b.deposit;
        } else {
            penalty = (b.deposit * a.noRevealPenaltyBps) / 10_000;
            refund = b.deposit - penalty;
            _credit(a.seller, penalty);
        }
        _credit(msg.sender, refund);
        emit RefundClaimed(id, msg.sender, refund, penalty);
    }

    // ================================================================== escrow

    function confirmDelivery(uint256 id) external nonReentrant {
        Auction storage a = _get(id);
        if (msg.sender != a.winner) revert NotAllowed();
        if (a.escrow != Escrow.Held) revert BadEscrowState();
        a.escrow = Escrow.Released;
        _credit(a.seller, a.winningBid);
        emit DeliveryConfirmed(id);
    }

    function claimProceeds(uint256 id) external nonReentrant {
        Auction storage a = _get(id);
        if (msg.sender != a.seller) revert NotAllowed();
        if (a.escrow != Escrow.Held || block.timestamp < a.releaseAt) revert BadEscrowState();
        a.escrow = Escrow.Released;
        _credit(a.seller, a.winningBid);
        emit ProceedsReleased(id);
    }

    function openDispute(uint256 id) external nonReentrant {
        Auction storage a = _get(id);
        if (msg.sender != a.winner) revert NotAllowed();
        if (a.escrow != Escrow.Held || block.timestamp >= a.releaseAt) revert BadEscrowState();
        a.escrow = Escrow.Disputed;
        emit DisputeOpened(id);
    }

    function resolveDispute(uint256 id, bool toSeller) external nonReentrant {
        Auction storage a = _get(id);
        if (msg.sender != a.escrowAgent) revert NotAllowed();
        if (a.escrow != Escrow.Disputed) revert BadEscrowState();
        a.escrow = Escrow.Released;
        _credit(toSeller ? a.seller : a.winner, a.winningBid);
        emit DisputeResolved(id, toSeller);
    }

    // =================================================================== views

    enum Stage {
        Bidding,
        Reveal,
        Finalizable,
        Finalized,
        Cancelled
    }

    function stage(uint256 id) external view returns (Stage) {
        Auction storage a = _get(id);
        if (a.cancelled) return Stage.Cancelled;
        if (a.finalized) return Stage.Finalized;
        if (block.timestamp < a.bidEnd) return Stage.Bidding;
        if (block.timestamp < a.revealEnd) return Stage.Reveal;
        return Stage.Finalizable;
    }

    function getAuction(uint256 id) external view returns (Auction memory) {
        return _get(id);
    }

    function getBid(uint256 id, address bidder) external view returns (Bid memory) {
        _get(id);
        return _bids[id][bidder];
    }

    // =============================================================== internals

    function _get(uint256 id) private view returns (Auction storage a) {
        a = _auctions[id];
        if (a.seller == address(0)) revert NotFound();
    }

    function _returnNft(uint256 id, Auction storage a) private {
        if (a.nft == address(0)) return;
        try IERC721Minimal(a.nft).transferFrom(address(this), a.seller, a.tokenId) {}
        catch {
            emit NftTransferFailed(id, a.seller);
        }
    }
}
