// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @notice Builds the human-readable text a user signs with their ML-DSA-87 key.
/// Signed bytes: prefix || "Quilox: <action> | chain <id> | contract <addr> | account <addr>
///                          | subject <n> | amount <n> | nonce <n>"
/// `prefix` is the wallet's message-signing domain, e.g. "qorechain-msg-v1|qorechain-diana|".
library QuiloxMessage {
    struct Intent {
        string action;
        address verifyingContract;
        address account;
        uint256 subject;
        uint256 amount;
        uint256 nonce;
    }

    function build(bytes memory prefix, Intent memory i) internal view returns (bytes memory) {
        bytes memory a = abi.encodePacked(prefix, "Quilox: ", i.action, " | chain ", _dec(block.chainid));
        bytes memory b =
            abi.encodePacked(" | contract ", _hex(i.verifyingContract), " | account ", _hex(i.account));
        bytes memory c = abi.encodePacked(
            " | subject ", _dec(i.subject), " | amount ", _dec(i.amount), " | nonce ", _dec(i.nonce)
        );
        return bytes.concat(a, b, c);
    }

    function _dec(uint256 v) private pure returns (bytes memory) {
        if (v == 0) return "0";
        uint256 t = v;
        uint256 len;
        while (t != 0) {
            len++;
            t /= 10;
        }
        bytes memory out = new bytes(len);
        while (v != 0) {
            len--;
            out[len] = bytes1(uint8(48 + (v % 10)));
            v /= 10;
        }
        return out;
    }

    function _hex(address a) private pure returns (bytes memory) {
        bytes16 sym = "0123456789abcdef";
        bytes memory out = new bytes(42);
        out[0] = 0x30; // '0'
        out[1] = 0x78; // 'x'
        uint160 x = uint160(a);
        for (uint256 k = 41; k > 1; k--) {
            out[k] = sym[uint8(x & 0xf)];
            x >>= 4;
        }
        return out;
    }
}
