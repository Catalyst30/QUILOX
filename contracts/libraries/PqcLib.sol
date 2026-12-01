// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @notice Fail-closed wrappers around the QoreChain PQC precompiles.
library PqcLib {
    address internal constant VERIFY = address(uint160(0x0A01));
    address internal constant KEY_STATUS = address(uint160(0x0A02));

    bytes4 internal constant VERIFY_SELECTOR = 0xf52bde0a; // pqcVerify(bytes,bytes,bytes)
    bytes4 internal constant KEY_STATUS_SELECTOR = 0x850dfe51; // pqcKeyStatus(address)

    uint8 internal constant ALG_ML_DSA_87 = 1;
    uint256 internal constant PUBKEY_LEN = 2592;
    uint256 internal constant SIG_LEN = 4627;
    uint256 internal constant VERIFY_BASE_GAS = 75_000;
    uint256 internal constant VERIFY_GAS_PER_BYTE = 8;

    /// @return ok true only if the account has a registered ML-DSA-87 key whose possession was proven.
    /// @return pubkey the registered 2592-byte public key (empty if !ok).
    function provenKey(address account) internal view returns (bool ok, bytes memory pubkey) {
        (bool success, bytes memory ret) =
            KEY_STATUS.staticcall(abi.encodeWithSelector(KEY_STATUS_SELECTOR, account));
        if (!success || ret.length < 128) return (false, "");
        (bool registered, uint8 algorithmId, bytes memory pk, bool proven) =
            abi.decode(ret, (bool, uint8, bytes, bool));
        if (!registered || !proven || algorithmId != ALG_ML_DSA_87 || pk.length != PUBKEY_LEN) {
            return (false, "");
        }
        return (true, pk);
    }

    function isProven(address account) internal view returns (bool ok) {
        (ok,) = provenKey(account);
    }

    /// @notice Verify an ML-DSA-87 signature through pqcVerify. Returns false on any anomaly.
    /// @dev Gas is capped: a malformed call to the precompile can otherwise burn all forwarded gas.
    function verify(bytes memory pubkey, bytes memory signature, bytes memory message)
        internal
        view
        returns (bool)
    {
        if (pubkey.length != PUBKEY_LEN || signature.length != SIG_LEN || message.length == 0) {
            return false;
        }
        bytes memory input = abi.encodeWithSelector(VERIFY_SELECTOR, pubkey, signature, message);
        uint256 gasCap = VERIFY_BASE_GAS + VERIFY_GAS_PER_BYTE * input.length;
        (bool success, bytes memory ret) = VERIFY.staticcall{gas: gasCap}(input);
        if (!success || ret.length != 32) return false;
        return abi.decode(ret, (uint256)) == 1;
    }
}
