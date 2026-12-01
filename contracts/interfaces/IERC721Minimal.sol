// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

interface IERC721Minimal {
    function transferFrom(address from, address to, uint256 tokenId) external;
}
