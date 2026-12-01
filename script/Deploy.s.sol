// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {Vault} from "../contracts/Vault.sol";
import {SealedAuction} from "../contracts/SealedAuction.sol";
import {FundraisingVault} from "../contracts/FundraisingVault.sol";
import {EncryptedRegistry} from "../contracts/EncryptedRegistry.sol";

/// forge script script/Deploy.s.sol --rpc-url $QORE_RPC_URL --private-key $DEPLOYER_KEY --broadcast
/// Env: GUARDIAN (address with a registered ML-DSA-87 key), MESSAGE_PREFIX (optional).
/// Testnet only: the PQC precompiles are not active on QoreChain mainnet yet.
/// The deployer needs a registered ML-DSA-87 key and an open, unscoped EVM window (deployments need one).
contract Deploy is Script {
    function run() external {
        address guardian = vm.envAddress("GUARDIAN");
        bytes memory prefix = bytes(vm.envOr("MESSAGE_PREFIX", string("qorechain-msg-v1|qorechain-diana|")));

        vm.startBroadcast();
        Vault vault = new Vault(guardian, prefix);
        SealedAuction auction = new SealedAuction(guardian, prefix);
        FundraisingVault fundraising = new FundraisingVault(guardian, prefix);
        EncryptedRegistry registry = new EncryptedRegistry();
        vm.stopBroadcast();

        console.log("Vault              ", address(vault));
        console.log("SealedAuction      ", address(auction));
        console.log("FundraisingVault   ", address(fundraising));
        console.log("EncryptedRegistry  ", address(registry));
        console.log("Deploy block       ", block.number);
    }
}
