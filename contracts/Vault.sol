// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {PqcGuard} from "./base/PqcGuard.sol";
import {QuiloxMessage} from "./libraries/QuiloxMessage.sol";

/// @title Quilox Vault
/// @notice Personal time-locked vault. Funds can only leave to the lock's owner, after the unlock
///         time, and only if the owner holds a proven ML-DSA-87 key. `withdrawWithProof` additionally
///         requires an ML-DSA-87 signature over the exact withdrawal (lock id and amount).
///         There is no owner, no admin and no way to move funds to anyone else.
///         The guardian can only pause, for at most PAUSE_MAX, then must wait PAUSE_COOLDOWN.
contract Vault is PqcGuard {
    error ZeroValue();
    error UnlockTimeInPast();
    error LockTooLong();
    error NoSuchLock();
    error StillLocked(uint256 unlockTime);
    error AlreadyWithdrawn();
    error TransferFailed();

    struct Lock {
        uint128 amount;
        uint64 unlockTime;
        bool withdrawn;
    }

    uint256 public constant MIN_DEPOSIT = 0.001 ether;
    uint256 public constant MAX_LOCK = 730 days;

    mapping(address => Lock[]) private _locks;

    event Deposited(address indexed owner, uint256 indexed lockId, uint256 amount, uint256 unlockTime);
    event Withdrawn(address indexed owner, uint256 indexed lockId, uint256 amount, bool withProof);

    constructor(address guardian_, bytes memory prefix_) PqcGuard(guardian_, prefix_) {}

    function deposit(uint256 unlockTime) external payable whenNotPaused returns (uint256 lockId) {
        if (msg.value < MIN_DEPOSIT) revert ZeroValue();
        if (unlockTime < block.timestamp) revert UnlockTimeInPast();
        if (unlockTime > block.timestamp + MAX_LOCK) revert LockTooLong();
        lockId = _locks[msg.sender].length;
        _locks[msg.sender].push(Lock(uint128(msg.value), uint64(unlockTime), false));
        emit Deposited(msg.sender, lockId, msg.value, unlockTime);
    }

    function withdraw(uint256 lockId) external nonReentrant whenNotPaused onlyProvenKey {
        _release(msg.sender, lockId, false);
    }

    function withdrawWithProof(uint256 lockId, bytes calldata sig) external nonReentrant whenNotPaused {
        Lock storage l = _lockOf(msg.sender, lockId);
        _checkProof(
            msg.sender,
            QuiloxMessage.Intent("withdraw lock", address(this), msg.sender, lockId, l.amount, 0),
            sig
        );
        _release(msg.sender, lockId, true);
    }

    function lockCount(address owner) external view returns (uint256) {
        return _locks[owner].length;
    }

    function getLock(address owner, uint256 lockId) external view returns (Lock memory) {
        if (lockId >= _locks[owner].length) revert NoSuchLock();
        return _locks[owner][lockId];
    }

    function _lockOf(address owner, uint256 lockId) private view returns (Lock storage l) {
        if (lockId >= _locks[owner].length) revert NoSuchLock();
        l = _locks[owner][lockId];
        if (l.withdrawn) revert AlreadyWithdrawn();
        if (block.timestamp < l.unlockTime) revert StillLocked(l.unlockTime);
    }

    function _release(address owner, uint256 lockId, bool withProof) private {
        Lock storage l = _lockOf(owner, lockId);
        uint256 amount = l.amount;
        l.withdrawn = true;
        (bool ok,) = owner.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit Withdrawn(owner, lockId, amount, withProof);
    }
}
