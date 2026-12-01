// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MockPqc} from "./mocks/MockPqc.sol";

abstract contract Base is Test {
    MockPqc internal pqc;
    address internal guardian = makeAddr("guardian");
    bytes internal constant PREFIX = "qorechain-msg-v1|qorechain-diana|";

    function setUpPqc() internal {
        MockPqc impl = new MockPqc();
        vm.etch(address(uint160(0x0A01)), address(impl).code);
        vm.etch(address(uint160(0x0A02)), address(impl).code);
        // Registration state lives at the pqcKeyStatus address.
        pqc = MockPqc(address(uint160(0x0A02)));
        pqc.register(guardian);
    }

    function registerKey(address account) internal {
        pqc.register(account);
    }

    function sign(address who, bytes memory message) internal view returns (bytes memory) {
        return pqc.makeSig(pqc.keyOf(who), message);
    }
}
