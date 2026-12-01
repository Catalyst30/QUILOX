// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {Vault} from "../contracts/Vault.sol";
import {PqcGuard} from "../contracts/base/PqcGuard.sol";

contract VaultTest is Base {
    Vault internal vault;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        setUpPqc();
        vault = new Vault(guardian, PREFIX);
        registerKey(alice);
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
    }

    function _lock(address who, uint256 amount, uint256 secs) internal returns (uint256 id) {
        vm.prank(who);
        id = vault.deposit{value: amount}(block.timestamp + secs);
    }

    function test_depositThenWithdraw() public {
        uint256 id = _lock(alice, 1 ether, 1 days);
        vm.warp(block.timestamp + 1 days);
        vm.prank(alice);
        vault.withdraw(id);
        assertEq(alice.balance, 10 ether);
    }

    function test_withdrawNeedsProvenKey() public {
        uint256 id = _lock(bob, 1 ether, 1 days);
        vm.warp(block.timestamp + 1 days);
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(PqcGuard.NoProvenPqcKey.selector, bob));
        vault.withdraw(id);
    }

    function test_cannotWithdrawEarly() public {
        uint256 id = _lock(alice, 1 ether, 1 days);
        vm.prank(alice);
        vm.expectRevert();
        vault.withdraw(id);
    }

    function test_cannotWithdrawTwice() public {
        uint256 id = _lock(alice, 1 ether, 1 days);
        vm.warp(block.timestamp + 1 days);
        vm.startPrank(alice);
        vault.withdraw(id);
        vm.expectRevert(Vault.AlreadyWithdrawn.selector);
        vault.withdraw(id);
        vm.stopPrank();
    }

    function test_withdrawWithProof() public {
        uint256 id = _lock(alice, 1 ether, 1 days);
        vm.warp(block.timestamp + 1 days);
        bytes memory sig = sign(alice, vault.intentMessage("withdraw lock", alice, id, 1 ether));
        vm.prank(alice);
        vault.withdrawWithProof(id, sig);
        assertEq(alice.balance, 10 ether);
        assertEq(vault.nonces(alice), 1);
    }

    function test_proofForOtherLockRejected() public {
        uint256 a = _lock(alice, 1 ether, 1 days);
        uint256 b = _lock(alice, 2 ether, 1 days);
        vm.warp(block.timestamp + 1 days);
        bytes memory sigForA = sign(alice, vault.intentMessage("withdraw lock", alice, a, 1 ether));
        vm.prank(alice);
        vm.expectRevert(PqcGuard.BadPqcSignature.selector);
        vault.withdrawWithProof(b, sigForA);
    }

    function test_proofFromWrongKeyRejected() public {
        registerKey(bob);
        uint256 id = _lock(alice, 1 ether, 1 days);
        vm.warp(block.timestamp + 1 days);
        bytes memory sig = sign(bob, vault.intentMessage("withdraw lock", alice, id, 1 ether));
        vm.prank(alice);
        vm.expectRevert(PqcGuard.BadPqcSignature.selector);
        vault.withdrawWithProof(id, sig);
    }

    function test_guardianPauseIsTimeBoxed() public {
        uint256 id = _lock(alice, 1 ether, 1 days);
        vm.warp(block.timestamp + 1 days);
        vm.prank(guardian);
        vault.pause();
        vm.prank(alice);
        vm.expectRevert();
        vault.withdraw(id);
        vm.warp(block.timestamp + vault.PAUSE_MAX());
        vm.prank(alice);
        vault.withdraw(id); // pause lapsed on its own
        assertEq(alice.balance, 10 ether);
    }

    function test_guardianCooldown() public {
        vm.prank(guardian);
        vault.pause();
        vm.warp(block.timestamp + vault.PAUSE_MAX());
        vm.prank(guardian);
        vm.expectRevert();
        vault.pause(); // still in cooldown
        vm.warp(block.timestamp + vault.PAUSE_COOLDOWN());
        vm.prank(guardian);
        vault.pause();
    }

    function test_onlyGuardianCanPause() public {
        vm.prank(alice);
        vm.expectRevert(PqcGuard.NotGuardian.selector);
        vault.pause();
    }
}
