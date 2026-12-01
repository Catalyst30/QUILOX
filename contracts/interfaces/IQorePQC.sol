// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @notice QoreChain post-quantum precompiles.
/// pqcVerify    @ 0x0000000000000000000000000000000000000A01  (selector 0xf52bde0a)
/// pqcKeyStatus @ 0x0000000000000000000000000000000000000A02  (selector 0x850dfe51)
/// Argument order and the four-value pqcKeyStatus return were taken from live
/// QoreChain Diana examples. Re-probe them against your target network before
/// deploying (see README, "Verify the precompile ABI").
interface IQorePQC {
    /// @dev ML-DSA-87: pubkey is 2592 bytes, signature is 4627 bytes.
    function pqcVerify(bytes calldata pubkey, bytes calldata signature, bytes calldata message)
        external
        view
        returns (bool);

    function pqcKeyStatus(address account)
        external
        view
        returns (bool registered, uint8 algorithmId, bytes memory pubkey, bool possessionProven);
}
