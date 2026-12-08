// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IAttestationRegistry {
    struct Record {
        address issuer;     // 20 bytes
        uint64 timestamp;   //  8 bytes  } packed into one storage slot
        bool revoked;       //  1 byte   }
        string cid;
    }

    error AlreadyRegistered(bytes32 contentHash);
    error NotFound(bytes32 contentHash);
    error Unauthorized(address caller, address expected);
    error AlreadyRevoked(bytes32 contentHash);
    error EmptyCid();

    event AttestationCreated(bytes32 indexed contentHash, address indexed issuer, string cid, uint64 timestamp);
    event AttestationRevoked(bytes32 indexed contentHash, address indexed issuer, uint64 timestamp);

    function register(bytes32 contentHash, string calldata cid) external;
    function revoke(bytes32 contentHash) external;
    function verify(bytes32 contentHash) external view returns (bool isValid, Record memory record);
}
