// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {PayoutLedger} from "./base/PayoutLedger.sol";
import {PqcLib} from "./libraries/PqcLib.sol";
import {QuiloxMessage} from "./libraries/QuiloxMessage.sol";

/// @title Quilox FundraisingVault
/// @notice Private presale / fundraising rounds with a soft and hard cap, milestone-based release and
///         investor protection. The creator can never pull funds directly:
///           1. after the round closes, funds above the soft cap are locked in this contract;
///           2. each milestone needs (a) its unlock time, (b) a release request by the creator,
///              (c) a waiting period, and (d) an ML-DSA-87-signed approval from the round's approver;
///           3. the approver can reject a request or halt the round, after which investors recover the
///              unreleased balance pro rata;
///           4. if the approver goes silent for APPROVER_TIMEOUT after a request, anyone can halt.
contract FundraisingVault is PayoutLedger {
    // ------------------------------------------------------------------ errors
    error NotFound();
    error BadParams();
    error WrongPhase();
    error NotAllowed();
    error ExceedsHardCap();
    error BelowMinimum();
    error NotRequested();
    error DelayNotElapsed();
    error MilestoneNotReady();
    error AlreadyReleased();
    error NothingToClaim();
    error NotRefundable();
    error TimeoutNotReached();

    // ------------------------------------------------------------------ types
    struct Milestone {
        uint16 bps;
        uint64 unlockTime;
        bool released;
    }

    struct Round {
        address creator;
        address approver;
        uint64 deadline;
        uint64 releaseDelay;
        bool allowlistOn;
        bool finalized;
        bool success;
        bool halted;
        uint256 softCap;
        uint256 hardCap;
        uint256 minContribution;
        uint256 raised;
        uint256 released;
        uint256 refundPool; // unreleased balance frozen at halt
        bytes32 dossierHash;
    }

    struct CreateParams {
        uint256 softCap;
        uint256 hardCap;
        uint256 minContribution;
        uint64 deadline;
        uint64 releaseDelay;
        address approver;
        bool allowlistOn;
        bytes32 dossierHash;
        string metadataURI;
        uint16[] milestoneBps;
        uint64[] milestoneUnlock;
    }

    enum State {
        Open,
        Failed,
        Funded,
        Halted,
        Completed
    }

    // --------------------------------------------------------------- constants
    uint256 public constant MIN_DEADLINE_LEAD = 1 hours;
    uint256 public constant MAX_DEADLINE = 365 days;
    uint256 public constant MIN_RELEASE_DELAY = 1 days;
    uint256 public constant MAX_RELEASE_DELAY = 30 days;
    uint256 public constant APPROVER_TIMEOUT = 60 days;
    uint256 public constant MAX_MILESTONES = 12;

    // ----------------------------------------------------------------- storage
    uint256 public roundCount;
    mapping(uint256 => Round) private _rounds;
    mapping(uint256 => Milestone[]) private _milestones;
    mapping(uint256 => mapping(uint256 => uint64)) public releaseRequestedAt;
    mapping(uint256 => mapping(address => uint256)) public contributions;
    mapping(uint256 => mapping(address => bool)) public refundClaimed;
    mapping(uint256 => mapping(address => bool)) public allowed;

    // ------------------------------------------------------------------ events
    event RoundCreated(
        uint256 indexed id,
        address indexed creator,
        address indexed approver,
        uint256 softCap,
        uint256 hardCap,
        uint64 deadline,
        bytes32 dossierHash,
        string metadataURI
    );
    event Invested(uint256 indexed id, address indexed investor, uint256 amount, uint256 totalRaised);
    event RoundFinalized(uint256 indexed id, bool success, uint256 raised);
    event ReleaseRequested(uint256 indexed id, uint256 indexed milestone);
    event ReleaseRejected(uint256 indexed id, uint256 indexed milestone);
    event ReleaseApproved(uint256 indexed id, uint256 indexed milestone, uint256 amount);
    event RoundHalted(uint256 indexed id, uint256 refundPool);
    event RefundCredited(uint256 indexed id, address indexed investor, uint256 amount);
    event AllowlistUpdated(uint256 indexed id, address indexed account, bool allowed);

    constructor(address guardian_, bytes memory prefix_) PayoutLedger(guardian_, prefix_) {}

    // ================================================================== create

    function createRound(CreateParams calldata p) external whenNotPaused onlyProvenKey returns (uint256 id) {
        if (p.softCap == 0 || p.softCap > p.hardCap || p.minContribution == 0) revert BadParams();
        if (p.deadline < block.timestamp + MIN_DEADLINE_LEAD || p.deadline > block.timestamp + MAX_DEADLINE) {
            revert BadParams();
        }
        if (p.releaseDelay < MIN_RELEASE_DELAY || p.releaseDelay > MAX_RELEASE_DELAY) revert BadParams();
        if (p.approver == address(0) || p.approver == msg.sender) revert BadParams();
        // The approver must be able to sign ML-DSA-87 approvals.
        if (!PqcLib.isProven(p.approver)) revert NoProvenPqcKey(p.approver);

        uint256 n = p.milestoneBps.length;
        if (n == 0 || n > MAX_MILESTONES || n != p.milestoneUnlock.length) revert BadParams();

        id = ++roundCount;
        Round storage r = _rounds[id];
        r.creator = msg.sender;
        r.approver = p.approver;
        r.deadline = p.deadline;
        r.releaseDelay = p.releaseDelay;
        r.allowlistOn = p.allowlistOn;
        r.softCap = p.softCap;
        r.hardCap = p.hardCap;
        r.minContribution = p.minContribution;
        r.dossierHash = p.dossierHash;

        uint256 sum;
        uint64 prev = p.deadline;
        for (uint256 i = 0; i < n; i++) {
            if (p.milestoneUnlock[i] < prev || p.milestoneBps[i] == 0) revert BadParams();
            prev = p.milestoneUnlock[i];
            sum += p.milestoneBps[i];
            _milestones[id].push(Milestone(p.milestoneBps[i], p.milestoneUnlock[i], false));
        }
        if (sum != 10_000) revert BadParams();

        emit RoundCreated(id, msg.sender, p.approver, p.softCap, p.hardCap, p.deadline, p.dossierHash, p.metadataURI);
    }

    function setAllowed(uint256 id, address[] calldata accounts, bool value) external {
        Round storage r = _get(id);
        if (msg.sender != r.creator) revert NotAllowed();
        if (r.finalized) revert WrongPhase();
        for (uint256 i = 0; i < accounts.length; i++) {
            allowed[id][accounts[i]] = value;
            emit AllowlistUpdated(id, accounts[i], value);
        }
    }

    // ================================================================== invest

    function invest(uint256 id) external payable nonReentrant whenNotPaused onlyProvenKey {
        Round storage r = _get(id);
        if (r.finalized || block.timestamp >= r.deadline) revert WrongPhase();
        if (msg.sender == r.creator || msg.sender == r.approver) revert NotAllowed();
        if (r.allowlistOn && !allowed[id][msg.sender]) revert NotAllowed();

        uint256 newRaised = r.raised + msg.value;
        if (newRaised > r.hardCap) revert ExceedsHardCap();
        // Only the final top-up to the hard cap may be smaller than the minimum.
        if (msg.value == 0 || (msg.value < r.minContribution && newRaised != r.hardCap)) revert BelowMinimum();

        r.raised = newRaised;
        contributions[id][msg.sender] += msg.value;
        emit Invested(id, msg.sender, msg.value, newRaised);
    }

    /// @notice Close the round once the deadline passes or the hard cap is reached.
    function finalize(uint256 id) external {
        Round storage r = _get(id);
        if (r.finalized) revert WrongPhase();
        if (block.timestamp < r.deadline && r.raised != r.hardCap) revert WrongPhase();
        r.finalized = true;
        r.success = r.raised >= r.softCap;
        emit RoundFinalized(id, r.success, r.raised);
    }

    // ================================================================= release

    function requestRelease(uint256 id, uint256 index) external {
        Round storage r = _get(id);
        if (msg.sender != r.creator) revert NotAllowed();
        if (!r.finalized || !r.success || r.halted) revert WrongPhase();
        Milestone storage m = _milestone(id, index);
        if (m.released) revert AlreadyReleased();
        if (block.timestamp < m.unlockTime) revert MilestoneNotReady();
        if (index != 0 && !_milestones[id][index - 1].released) revert MilestoneNotReady();
        if (releaseRequestedAt[id][index] != 0) revert WrongPhase();
        releaseRequestedAt[id][index] = uint64(block.timestamp);
        emit ReleaseRequested(id, index);
    }

    /// @notice Approver approves a requested release with an ML-DSA-87 proof over the exact amount.
    function approveRelease(uint256 id, uint256 index, bytes calldata sig) external {
        Round storage r = _get(id);
        if (msg.sender != r.approver) revert NotAllowed();
        if (r.halted) revert WrongPhase();
        Milestone storage m = _milestone(id, index);
        if (m.released) revert AlreadyReleased();

        uint64 requestedAt = releaseRequestedAt[id][index];
        if (requestedAt == 0) revert NotRequested();
        if (block.timestamp < uint256(requestedAt) + r.releaseDelay) revert DelayNotElapsed();

        bool last = index == _milestones[id].length - 1;
        uint256 amount = last ? r.raised - r.released : (r.raised * m.bps) / 10_000;

        _checkProof(
            msg.sender,
            QuiloxMessage.Intent("approve release", address(this), msg.sender, (id << 8) | index, amount, 0),
            sig
        );

        m.released = true;
        r.released += amount;
        _credit(r.creator, amount);
        emit ReleaseApproved(id, index, amount);
    }

    function rejectRelease(uint256 id, uint256 index) external {
        Round storage r = _get(id);
        if (msg.sender != r.approver) revert NotAllowed();
        if (releaseRequestedAt[id][index] == 0) revert NotRequested();
        releaseRequestedAt[id][index] = 0;
        emit ReleaseRejected(id, index);
    }

    // ================================================================== protect

    /// @notice Approver halts the round; investors can then reclaim the unreleased balance pro rata.
    function halt(uint256 id) external onlyProvenKey {
        Round storage r = _get(id);
        if (msg.sender != r.approver) revert NotAllowed();
        _halt(id, r);
    }

    /// @notice Anyone may halt if the approver ignored a release request for APPROVER_TIMEOUT.
    function haltOnApproverTimeout(uint256 id, uint256 index) external {
        Round storage r = _get(id);
        uint64 requestedAt = releaseRequestedAt[id][index];
        if (requestedAt == 0 || _milestone(id, index).released) revert NotRequested();
        if (block.timestamp <= uint256(requestedAt) + APPROVER_TIMEOUT) revert TimeoutNotReached();
        _halt(id, r);
    }

    /// @notice Credit an investor's refund (failed round: full; halted round: pro rata of the unreleased balance).
    function claimRefund(uint256 id) external nonReentrant {
        Round storage r = _get(id);
        uint256 contributed = contributions[id][msg.sender];
        if (contributed == 0) revert NothingToClaim();
        if (refundClaimed[id][msg.sender]) revert NothingToClaim();

        uint256 refund;
        if (r.finalized && !r.success) {
            refund = contributed;
        } else if (r.halted) {
            refund = (contributed * r.refundPool) / r.raised;
        } else {
            revert NotRefundable();
        }
        refundClaimed[id][msg.sender] = true;
        _credit(msg.sender, refund);
        emit RefundCredited(id, msg.sender, refund);
    }

    // =================================================================== views

    function state(uint256 id) external view returns (State) {
        Round storage r = _get(id);
        if (r.halted) return State.Halted;
        if (!r.finalized) return State.Open;
        if (!r.success) return State.Failed;
        if (r.released == r.raised) return State.Completed;
        return State.Funded;
    }

    function getRound(uint256 id) external view returns (Round memory) {
        return _get(id);
    }

    function milestoneCount(uint256 id) external view returns (uint256) {
        _get(id);
        return _milestones[id].length;
    }

    function getMilestone(uint256 id, uint256 index) external view returns (Milestone memory) {
        return _milestone(id, index);
    }

    // =============================================================== internals

    function _halt(uint256 id, Round storage r) private {
        if (!r.finalized || !r.success || r.halted) revert WrongPhase();
        r.halted = true;
        r.refundPool = r.raised - r.released;
        emit RoundHalted(id, r.refundPool);
    }

    function _get(uint256 id) private view returns (Round storage r) {
        r = _rounds[id];
        if (r.creator == address(0)) revert NotFound();
    }

    function _milestone(uint256 id, uint256 index) private view returns (Milestone storage m) {
        _get(id);
        if (index >= _milestones[id].length) revert BadParams();
        m = _milestones[id][index];
    }
}
