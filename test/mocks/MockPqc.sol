// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @notice Test stand-in for BOTH QoreChain PQC precompiles (etched at 0x0A01 and 0x0A02).
/// It does not do real ML-DSA: a "signature" is valid iff its first 32 bytes equal
/// keccak256(pubkey || message) and it is 4627 bytes long. Real ML-DSA-87 must be exercised on the testnet.
contract MockPqc {
    mapping(address => bool) public registered;

    function register(address account) external {
        registered[account] = true;
    }

    function pqcKeyStatus(address account) external view returns (bool, uint8, bytes memory, bool) {
        if (!registered[account]) return (false, 0, "", false);
        return (true, 1, keyOf(account), true);
    }

    function pqcVerify(bytes calldata pubkey, bytes calldata sig, bytes calldata message) external pure returns (bool) {
        if (sig.length != 4627) return false;
        return bytes32(sig[0:32]) == keccak256(abi.encodePacked(pubkey, message));
    }

    function keyOf(address account) public pure returns (bytes memory pk) {
        pk = new bytes(2592);
        bytes20 b = bytes20(account);
        for (uint256 i = 0; i < 2592; i++) {
            pk[i] = b[i % 20];
        }
    }

    function makeSig(bytes memory pubkey, bytes memory message) public pure returns (bytes memory s) {
        s = new bytes(4627);
        bytes32 h = keccak256(abi.encodePacked(pubkey, message));
        for (uint256 i = 0; i < 32; i++) {
            s[i] = h[i];
        }
    }
}
