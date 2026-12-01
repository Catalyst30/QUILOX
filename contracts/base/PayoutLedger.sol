// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {PqcGuard} from "./PqcGuard.sol";
import {QuiloxMessage} from "../libraries/QuiloxMessage.sol";

/// @notice Pull-payment ledger. Contracts credit balances; withdrawing needs a proven PQ key
///         or, stronger, an ML-DSA-87 proof over the exact amount.
abstract contract PayoutLedger is PqcGuard {
    error NothingToWithdraw();
    error TransferFailed();

    event PayoutCredited(address indexed account, uint256 amount);
    event PayoutWithdrawn(address indexed account, uint256 amount, bool withProof);

    mapping(address => uint256) public pending;

    constructor(address guardian_, bytes memory prefix_) PqcGuard(guardian_, prefix_) {}

    function withdraw() external nonReentrant whenNotPaused onlyProvenKey {
        _payout(msg.sender, false);
    }

    function withdrawWithProof(bytes calldata sig) external nonReentrant whenNotPaused {
        uint256 amount = pending[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        _checkProof(
            msg.sender,
            QuiloxMessage.Intent("withdraw payout", address(this), msg.sender, 0, amount, 0),
            sig
        );
        _payout(msg.sender, true);
    }

    function _credit(address account, uint256 amount) internal {
        if (amount == 0) return;
        pending[account] += amount;
        emit PayoutCredited(account, amount);
    }

    function _payout(address account, bool withProof) private {
        uint256 amount = pending[account];
        if (amount == 0) revert NothingToWithdraw();
        pending[account] = 0;
        (bool ok,) = account.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit PayoutWithdrawn(account, amount, withProof);
    }
}
