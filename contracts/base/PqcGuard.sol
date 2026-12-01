// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {PqcLib} from "../libraries/PqcLib.sol";
import {QuiloxMessage} from "../libraries/QuiloxMessage.sol";

/// @notice Shared post-quantum controls for every Quilox value contract.
///  - `onlyProvenKey`: caller must hold a registered, possession-proven ML-DSA-87 key.
///  - `_checkProof`: optional stronger check, an ML-DSA-87 signature over the exact action.
///  - Guardian circuit breaker: easy to tighten (pause, time-boxed), cannot freeze funds forever.
abstract contract PqcGuard {
    error NoProvenPqcKey(address account);
    error BadPqcSignature();
    error IsPaused(uint256 until);
    error NotGuardian();
    error PauseCooldown(uint256 allowedAfter);
    error Reentrancy();

    event CircuitBreakerTripped(address indexed guardian, uint256 until);
    event CircuitBreakerReset(address indexed guardian);

    /// @dev A pause lapses by itself after this long.
    uint256 public constant PAUSE_MAX = 7 days;
    /// @dev After a pause ends, the guardian must wait this long before pausing again.
    uint256 public constant PAUSE_COOLDOWN = 3 days;

    address public immutable guardian;
    bytes internal messagePrefix;

    mapping(address => uint256) public nonces;
    uint256 public pausedUntil;
    uint256 public pauseAllowedAfter;

    uint256 private _reentrancyStatus = 1;

    constructor(address guardian_, bytes memory messagePrefix_) {
        guardian = guardian_;
        messagePrefix = messagePrefix_;
    }

    modifier nonReentrant() {
        if (_reentrancyStatus == 2) revert Reentrancy();
        _reentrancyStatus = 2;
        _;
        _reentrancyStatus = 1;
    }

    modifier whenNotPaused() {
        if (block.timestamp < pausedUntil) revert IsPaused(pausedUntil);
        _;
    }

    modifier onlyProvenKey() {
        if (!PqcLib.isProven(msg.sender)) revert NoProvenPqcKey(msg.sender);
        _;
    }

    // ------------------------------------------------------------ circuit breaker

    function pause() external {
        if (msg.sender != guardian) revert NotGuardian();
        if (!PqcLib.isProven(msg.sender)) revert NoProvenPqcKey(msg.sender);
        if (block.timestamp < pauseAllowedAfter) revert PauseCooldown(pauseAllowedAfter);
        uint256 until = block.timestamp + PAUSE_MAX;
        pausedUntil = until;
        pauseAllowedAfter = until + PAUSE_COOLDOWN;
        emit CircuitBreakerTripped(msg.sender, until);
    }

    function unpause() external {
        if (msg.sender != guardian) revert NotGuardian();
        pausedUntil = block.timestamp;
        emit CircuitBreakerReset(msg.sender);
    }

    // ------------------------------------------------------------------- proofs

    /// @notice The exact bytes `account` must sign (ML-DSA-87) for its next proof-gated action.
    function intentMessage(string calldata action, address account, uint256 subject, uint256 amount)
        external
        view
        returns (bytes memory)
    {
        return QuiloxMessage.build(
            messagePrefix,
            QuiloxMessage.Intent(action, address(this), account, subject, amount, nonces[account])
        );
    }

    /// @dev Verifies `sig` against the account's *registered* key (never a caller-supplied one),
    ///      then consumes the account's nonce so the proof cannot be replayed.
    function _checkProof(address account, QuiloxMessage.Intent memory intent, bytes calldata sig) internal {
        (bool ok, bytes memory pk) = PqcLib.provenKey(account);
        if (!ok) revert NoProvenPqcKey(account);
        intent.nonce = nonces[account];
        bytes memory message = QuiloxMessage.build(messagePrefix, intent);
        if (!PqcLib.verify(pk, sig, message)) revert BadPqcSignature();
        nonces[account] = intent.nonce + 1;
    }
}
