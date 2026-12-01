// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {SealedAuction} from "../contracts/SealedAuction.sol";
import {PqcGuard} from "../contracts/base/PqcGuard.sol";

contract SealedAuctionTest is Base {
    SealedAuction internal auction;
    address internal seller = makeAddr("seller");
    address internal b1 = makeAddr("bidder1");
    address internal b2 = makeAddr("bidder2");
    address internal agent = makeAddr("agent");
    bytes32 internal constant SALT1 = keccak256("salt1");
    bytes32 internal constant SALT2 = keccak256("salt2");

    uint64 internal bidEnd;
    uint64 internal revealEnd;

    function setUp() public {
        setUpPqc();
        auction = new SealedAuction(guardian, PREFIX);
        address[4] memory all = [seller, b1, b2, agent];
        for (uint256 i = 0; i < all.length; i++) {
            registerKey(all[i]);
            vm.deal(all[i], 100 ether);
        }
        bidEnd = uint64(block.timestamp + 1 hours);
        revealEnd = uint64(block.timestamp + 2 hours);
    }

    function _create(address escrowAgent, uint64 deliveryWindow) internal returns (uint256 id) {
        SealedAuction.CreateParams memory p = SealedAuction.CreateParams({
            reservePrice: 1 ether,
            bidEnd: bidEnd,
            revealEnd: revealEnd,
            escrowAgent: escrowAgent,
            deliveryWindow: deliveryWindow,
            noRevealPenaltyBps: 500,
            nft: address(0),
            tokenId: 0,
            assetHash: keccak256("1962 Ferrari 250 GTO dossier"),
            metadataURI: "ipfs://lot"
        });
        vm.prank(seller);
        id = auction.createAuction(p);
    }

    function _bid(uint256 id, address who, uint256 amount, bytes32 salt, uint256 deposit) internal {
        bytes32 c = auction.commitmentOf(id, who, amount, salt);
        vm.prank(who);
        auction.placeBid{value: deposit}(id, c, bytes32(0));
    }

    function _reveal(uint256 id, address who, uint256 amount, bytes32 salt) internal {
        vm.prank(who);
        auction.revealBid(id, amount, salt);
    }

    function _runToFinalize(uint256 id) internal {
        _bid(id, b1, 2 ether, SALT1, 3 ether);
        _bid(id, b2, 1.5 ether, SALT2, 1.5 ether);
        vm.warp(bidEnd);
        _reveal(id, b1, 2 ether, SALT1);
        _reveal(id, b2, 1.5 ether, SALT2);
        vm.warp(revealEnd);
        auction.finalize(id);
    }

    function test_happyPathNoEscrow() public {
        uint256 id = _create(address(0), 0);
        _runToFinalize(id);

        SealedAuction.Auction memory a = auction.getAuction(id);
        assertEq(a.winner, b1);
        assertEq(a.winningBid, 2 ether);
        assertEq(auction.pending(seller), 2 ether);

        vm.prank(b1);
        auction.claimRefund(id);
        vm.prank(b2);
        auction.claimRefund(id);
        assertEq(auction.pending(b1), 1 ether); // 3 deposited - 2 won
        assertEq(auction.pending(b2), 1.5 ether);

        uint256 before = seller.balance;
        vm.prank(seller);
        auction.withdraw();
        assertEq(seller.balance, before + 2 ether);
    }

    function test_bidIsHiddenUntilReveal() public {
        uint256 id = _create(address(0), 0);
        _bid(id, b1, 2 ether, SALT1, 3 ether);
        SealedAuction.Bid memory b = auction.getBid(id, b1);
        assertEq(b.amount, 0);
        assertFalse(b.revealed);
    }

    function test_cannotRevealWrongAmount() public {
        uint256 id = _create(address(0), 0);
        _bid(id, b1, 2 ether, SALT1, 3 ether);
        vm.warp(bidEnd);
        vm.prank(b1);
        vm.expectRevert(SealedAuction.BadReveal.selector);
        auction.revealBid(id, 1.9 ether, SALT1);
    }

    function test_cannotBidAfterClose() public {
        uint256 id = _create(address(0), 0);
        vm.warp(bidEnd);
        bytes32 c = auction.commitmentOf(id, b1, 2 ether, SALT1);
        vm.prank(b1);
        vm.expectRevert(SealedAuction.WrongPhase.selector);
        auction.placeBid{value: 2 ether}(id, c, bytes32(0));
    }

    function test_bidNeedsProvenKey() public {
        uint256 id = _create(address(0), 0);
        address nobody = makeAddr("nobody");
        vm.deal(nobody, 5 ether);
        bytes32 c = auction.commitmentOf(id, nobody, 2 ether, SALT1);
        vm.prank(nobody);
        vm.expectRevert(abi.encodeWithSelector(PqcGuard.NoProvenPqcKey.selector, nobody));
        auction.placeBid{value: 2 ether}(id, c, bytes32(0));
    }

    function test_depositBelowReserveRejected() public {
        uint256 id = _create(address(0), 0);
        bytes32 c = auction.commitmentOf(id, b1, 2 ether, SALT1);
        vm.prank(b1);
        vm.expectRevert(abi.encodeWithSelector(SealedAuction.DepositTooLow.selector, 1 ether));
        auction.placeBid{value: 0.5 ether}(id, c, bytes32(0));
    }

    function test_unrevealedBidPaysPenaltyToSeller() public {
        uint256 id = _create(address(0), 0);
        _bid(id, b1, 2 ether, SALT1, 2 ether);
        _bid(id, b2, 1.5 ether, SALT2, 1.5 ether);
        vm.warp(bidEnd);
        _reveal(id, b2, 1.5 ether, SALT2); // b1 never reveals
        vm.warp(revealEnd);
        auction.finalize(id);

        vm.prank(b1);
        auction.claimRefund(id);
        assertEq(auction.pending(b1), 1.9 ether); // 2 ether minus 5%
        assertEq(auction.pending(seller), 1.5 ether + 0.1 ether); // winning bid + penalty
    }

    function test_reserveNotMetRefundsEveryone() public {
        uint256 id = _create(address(0), 0);
        _bid(id, b1, 0.8 ether, SALT1, 1 ether);
        vm.warp(bidEnd);
        _reveal(id, b1, 0.8 ether, SALT1);
        vm.warp(revealEnd);
        auction.finalize(id);
        assertEq(auction.getAuction(id).winner, address(0));
        vm.prank(b1);
        auction.claimRefund(id);
        assertEq(auction.pending(b1), 1 ether);
        assertEq(auction.pending(seller), 0);
    }

    function test_escrowBuyerConfirms() public {
        uint256 id = _create(agent, 7 days);
        _runToFinalize(id);
        assertEq(auction.pending(seller), 0);
        vm.prank(b1);
        auction.confirmDelivery(id);
        assertEq(auction.pending(seller), 2 ether);
    }

    function test_escrowSellerClaimsAfterWindow() public {
        uint256 id = _create(agent, 7 days);
        _runToFinalize(id);
        vm.prank(seller);
        vm.expectRevert(SealedAuction.BadEscrowState.selector);
        auction.claimProceeds(id);
        vm.warp(block.timestamp + 7 days);
        vm.prank(seller);
        auction.claimProceeds(id);
        assertEq(auction.pending(seller), 2 ether);
    }

    function test_escrowDisputeResolvedForBuyer() public {
        uint256 id = _create(agent, 7 days);
        _runToFinalize(id);
        vm.prank(b1);
        auction.openDispute(id);
        vm.prank(agent);
        auction.resolveDispute(id, false);
        assertEq(auction.pending(b1), 2 ether);
        assertEq(auction.pending(seller), 0);
    }

    function test_sellerCanCancelOnlyWithoutBids() public {
        uint256 id = _create(address(0), 0);
        uint256 id2 = _create(address(0), 0);
        _bid(id2, b1, 2 ether, SALT1, 2 ether);

        vm.prank(seller);
        auction.cancel(id);
        vm.prank(seller);
        vm.expectRevert(SealedAuction.HasBids.selector);
        auction.cancel(id2);
    }

    function test_sellerCannotBid() public {
        uint256 id = _create(address(0), 0);
        bytes32 c = auction.commitmentOf(id, seller, 2 ether, SALT1);
        vm.prank(seller);
        vm.expectRevert(SealedAuction.NotAllowed.selector);
        auction.placeBid{value: 2 ether}(id, c, bytes32(0));
    }

    function test_withdrawWithProof() public {
        uint256 id = _create(address(0), 0);
        _runToFinalize(id);
        bytes memory sig = sign(seller, auction.intentMessage("withdraw payout", seller, 0, 2 ether));
        uint256 before = seller.balance;
        vm.prank(seller);
        auction.withdrawWithProof(sig);
        assertEq(seller.balance, before + 2 ether);
    }
}
