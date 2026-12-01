// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {FundraisingVault} from "../contracts/FundraisingVault.sol";
import {PqcGuard} from "../contracts/base/PqcGuard.sol";

contract FundraisingVaultTest is Base {
    FundraisingVault internal fund;
    address internal creator = makeAddr("creator");
    address internal approver = makeAddr("approver");
    address internal inv1 = makeAddr("inv1");
    address internal inv2 = makeAddr("inv2");
    uint64 internal deadline;

    function setUp() public {
        setUpPqc();
        fund = new FundraisingVault(guardian, PREFIX);
        address[4] memory all = [creator, approver, inv1, inv2];
        for (uint256 i = 0; i < all.length; i++) {
            registerKey(all[i]);
            vm.deal(all[i], 100 ether);
        }
        deadline = uint64(block.timestamp + 7 days);
    }

    function _create() internal returns (uint256 id) {
        uint16[] memory bps = new uint16[](2);
        bps[0] = 4000;
        bps[1] = 6000;
        uint64[] memory unlock = new uint64[](2);
        unlock[0] = deadline;
        unlock[1] = deadline + 30 days;
        FundraisingVault.CreateParams memory p = FundraisingVault.CreateParams({
            softCap: 10 ether,
            hardCap: 20 ether,
            minContribution: 1 ether,
            deadline: deadline,
            releaseDelay: 1 days,
            approver: approver,
            allowlistOn: false,
            dossierHash: keccak256("dossier"),
            metadataURI: "ipfs://round",
            milestoneBps: bps,
            milestoneUnlock: unlock
        });
        vm.prank(creator);
        id = fund.createRound(p);
    }

    function _fund(uint256 id, uint256 a1, uint256 a2) internal {
        vm.prank(inv1);
        fund.invest{value: a1}(id);
        vm.prank(inv2);
        fund.invest{value: a2}(id);
        vm.warp(deadline);
        fund.finalize(id);
    }

    function test_successAndMilestoneRelease() public {
        uint256 id = _create();
        _fund(id, 8 ether, 4 ether); // 12 ether raised >= soft cap
        assertEq(uint256(fund.state(id)), uint256(FundraisingVault.State.Funded));

        vm.prank(creator);
        fund.requestRelease(id, 0);
        vm.warp(block.timestamp + 1 days);

        uint256 amount = (12 ether * 4000) / 10_000;
        bytes memory sig = sign(approver, fund.intentMessage("approve release", approver, (id << 8) | 0, amount));
        vm.prank(approver);
        fund.approveRelease(id, 0, sig);
        assertEq(fund.pending(creator), amount);
    }

    function test_creatorCannotSelfApprove() public {
        uint256 id = _create();
        _fund(id, 8 ether, 4 ether);
        vm.startPrank(creator);
        fund.requestRelease(id, 0);
        vm.warp(block.timestamp + 1 days);
        vm.expectRevert(FundraisingVault.NotAllowed.selector);
        fund.approveRelease(id, 0, new bytes(4627));
        vm.stopPrank();
    }

    function test_releaseNeedsDelay() public {
        uint256 id = _create();
        _fund(id, 8 ether, 4 ether);
        vm.prank(creator);
        fund.requestRelease(id, 0);
        bytes memory sig = sign(approver, fund.intentMessage("approve release", approver, (id << 8) | 0, 4.8 ether));
        vm.prank(approver);
        vm.expectRevert(FundraisingVault.DelayNotElapsed.selector);
        fund.approveRelease(id, 0, sig);
    }

    function test_failedRoundRefundsInFull() public {
        uint256 id = _create();
        _fund(id, 3 ether, 2 ether); // 5 ether < soft cap
        assertEq(uint256(fund.state(id)), uint256(FundraisingVault.State.Failed));
        vm.prank(inv1);
        fund.claimRefund(id);
        vm.prank(inv2);
        fund.claimRefund(id);
        assertEq(fund.pending(inv1), 3 ether);
        assertEq(fund.pending(inv2), 2 ether);
    }

    function test_haltRefundsUnreleasedProRata() public {
        uint256 id = _create();
        _fund(id, 8 ether, 4 ether);
        vm.prank(creator);
        fund.requestRelease(id, 0);
        vm.warp(block.timestamp + 1 days);
        uint256 amount = (12 ether * 4000) / 10_000;
        bytes memory sig = sign(approver, fund.intentMessage("approve release", approver, (id << 8) | 0, amount));
        vm.prank(approver);
        fund.approveRelease(id, 0, sig);

        vm.prank(approver);
        fund.halt(id);
        // unreleased = 12 - 4.8 = 7.2 ether; inv1 owns 8/12 of it.
        vm.prank(inv1);
        fund.claimRefund(id);
        assertEq(fund.pending(inv1), (8 ether * 7.2 ether) / 12 ether);
    }

    function test_anyoneCanHaltIfApproverSilent() public {
        uint256 id = _create();
        _fund(id, 8 ether, 4 ether);
        vm.prank(creator);
        fund.requestRelease(id, 0);
        vm.expectRevert(FundraisingVault.TimeoutNotReached.selector);
        fund.haltOnApproverTimeout(id, 0);
        vm.warp(block.timestamp + fund.APPROVER_TIMEOUT() + 1);
        fund.haltOnApproverTimeout(id, 0);
        assertEq(uint256(fund.state(id)), uint256(FundraisingVault.State.Halted));
    }

    function test_hardCapEnforced() public {
        uint256 id = _create();
        vm.prank(inv1);
        vm.expectRevert(FundraisingVault.ExceedsHardCap.selector);
        fund.invest{value: 21 ether}(id);
    }

    function test_investNeedsProvenKey() public {
        uint256 id = _create();
        address nobody = makeAddr("nobody");
        vm.deal(nobody, 5 ether);
        vm.prank(nobody);
        vm.expectRevert(abi.encodeWithSelector(PqcGuard.NoProvenPqcKey.selector, nobody));
        fund.invest{value: 2 ether}(id);
    }

    function test_allowlistGatesInvestors() public {
        uint16[] memory bps = new uint16[](1);
        bps[0] = 10_000;
        uint64[] memory unlock = new uint64[](1);
        unlock[0] = deadline;
        FundraisingVault.CreateParams memory p = FundraisingVault.CreateParams({
            softCap: 1 ether,
            hardCap: 5 ether,
            minContribution: 1 ether,
            deadline: deadline,
            releaseDelay: 1 days,
            approver: approver,
            allowlistOn: true,
            dossierHash: bytes32(0),
            metadataURI: "",
            milestoneBps: bps,
            milestoneUnlock: unlock
        });
        vm.prank(creator);
        uint256 id = fund.createRound(p);

        vm.prank(inv1);
        vm.expectRevert(FundraisingVault.NotAllowed.selector);
        fund.invest{value: 1 ether}(id);

        address[] memory list = new address[](1);
        list[0] = inv1;
        vm.prank(creator);
        fund.setAllowed(id, list, true);
        vm.prank(inv1);
        fund.invest{value: 1 ether}(id);
    }
}
