// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EncryptedRegistry} from "../contracts/EncryptedRegistry.sol";

contract EncryptedRegistryTest is Test {
    EncryptedRegistry internal reg;
    address internal owner = makeAddr("owner");
    address internal reader = makeAddr("reader");

    function setUp() public {
        reg = new EncryptedRegistry();
    }

    function test_registerAndGrant() public {
        address[] memory r = new address[](1);
        r[0] = reader;
        string[] memory e = new string[](1);
        e[0] = "ipfs://envelope";
        vm.prank(owner);
        uint256 id = reg.register(keccak256("ctx"), keccak256("bundle"), EncryptedRegistry.Kind.Provenance, "ipfs://bundle", r, e);
        assertTrue(reg.hasAccess(id, reader));
        assertFalse(reg.hasAccess(id, owner));
    }

    function test_onlyOwnerManagesAccess() public {
        address[] memory r = new address[](0);
        string[] memory e = new string[](0);
        vm.prank(owner);
        uint256 id = reg.register(bytes32(0), keccak256("bundle"), EncryptedRegistry.Kind.Kyc, "ipfs://b", r, e);
        vm.prank(reader);
        vm.expectRevert(EncryptedRegistry.NotOwner.selector);
        reg.grantAccess(id, reader, "x");
        vm.prank(owner);
        reg.grantAccess(id, reader, "ipfs://env");
        vm.prank(owner);
        reg.revokeAccess(id, reader);
        assertFalse(reg.hasAccess(id, reader));
    }

    function test_kemKeyLengthChecked() public {
        vm.prank(owner);
        vm.expectRevert(EncryptedRegistry.BadParams.selector);
        reg.publishKemKey(new bytes(100));
        vm.prank(owner);
        reg.publishKemKey(new bytes(1568));
        assertEq(reg.kemKeyOf(owner).length, 1568);
    }
}
