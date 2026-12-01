// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @title Quilox EncryptedRegistry
/// @notice On-chain index for client-side-encrypted documents (provenance, appraisals, KYC, condition
///         reports, contracts). The chain never sees plaintext or keys: it stores a hash of the encrypted
///         bundle, where to fetch it, and which addresses hold a key envelope for it.
///         Each envelope is an ML-KEM-1024 encapsulation to the recipient's published key; the envelope
///         itself lives off-chain (referenced by `envelopeURI` in events).
///
/// Revocation only stops future envelope delivery. Anyone who already decrypted a document keeps what
/// they read, so share accordingly.
contract EncryptedRegistry {
    error BadParams();
    error NotOwner();
    error NotFound();

    enum Kind {
        Provenance,
        Appraisal,
        Kyc,
        Condition,
        Legal,
        Other
    }

    struct Record {
        address owner;
        Kind kind;
        uint64 createdAt;
        bytes32 contextKey; // e.g. keccak256(abi.encode("auction", auctionContract, auctionId))
        bytes32 ciphertextHash; // SHA-256 of the encrypted bundle
        string uri;
    }

    /// @dev ML-KEM-1024 encapsulation key size in bytes (FIPS 203).
    uint256 public constant KEM_KEY_LEN = 1568;
    uint256 public constant MAX_RECIPIENTS = 50;

    uint256 public recordCount;
    mapping(uint256 => Record) private _records;
    mapping(uint256 => mapping(address => bool)) public hasAccess;
    mapping(address => bytes) private _kemKeys;

    event KemKeyPublished(address indexed account, bytes32 keyHash);
    event RecordRegistered(
        uint256 indexed id,
        address indexed owner,
        bytes32 indexed contextKey,
        Kind kind,
        bytes32 ciphertextHash,
        string uri
    );
    event AccessGranted(uint256 indexed id, address indexed recipient, string envelopeURI);
    event AccessRevoked(uint256 indexed id, address indexed recipient);

    // ------------------------------------------------------------------ keys

    function publishKemKey(bytes calldata encapsulationKey) external {
        if (encapsulationKey.length != KEM_KEY_LEN) revert BadParams();
        _kemKeys[msg.sender] = encapsulationKey;
        emit KemKeyPublished(msg.sender, keccak256(encapsulationKey));
    }

    function kemKeyOf(address account) external view returns (bytes memory) {
        return _kemKeys[account];
    }

    // --------------------------------------------------------------- records

    function register(
        bytes32 contextKey,
        bytes32 ciphertextHash,
        Kind kind,
        string calldata uri,
        address[] calldata recipients,
        string[] calldata envelopeURIs
    ) external returns (uint256 id) {
        if (ciphertextHash == bytes32(0) || bytes(uri).length == 0) revert BadParams();
        if (recipients.length > MAX_RECIPIENTS || recipients.length != envelopeURIs.length) revert BadParams();

        id = ++recordCount;
        _records[id] = Record(msg.sender, kind, uint64(block.timestamp), contextKey, ciphertextHash, uri);
        emit RecordRegistered(id, msg.sender, contextKey, kind, ciphertextHash, uri);

        for (uint256 i = 0; i < recipients.length; i++) {
            _grant(id, recipients[i], envelopeURIs[i]);
        }
    }

    function grantAccess(uint256 id, address recipient, string calldata envelopeURI) external {
        if (_get(id).owner != msg.sender) revert NotOwner();
        _grant(id, recipient, envelopeURI);
    }

    function revokeAccess(uint256 id, address recipient) external {
        if (_get(id).owner != msg.sender) revert NotOwner();
        hasAccess[id][recipient] = false;
        emit AccessRevoked(id, recipient);
    }

    function getRecord(uint256 id) external view returns (Record memory) {
        return _get(id);
    }

    function _grant(uint256 id, address recipient, string memory envelopeURI) private {
        if (recipient == address(0)) revert BadParams();
        hasAccess[id][recipient] = true;
        emit AccessGranted(id, recipient, envelopeURI);
    }

    function _get(uint256 id) private view returns (Record storage r) {
        r = _records[id];
        if (r.owner == address(0)) revert NotFound();
    }
}
