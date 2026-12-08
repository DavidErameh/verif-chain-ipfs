// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IAttestationRegistry} from "./IAttestationRegistry.sol";

contract AttestationRegistry is IAttestationRegistry {
    mapping(bytes32 => Record) private _records;

    function register(bytes32 contentHash, string calldata cid) external {
        if (_records[contentHash].issuer != address(0)) revert AlreadyRegistered(contentHash);
        if (bytes(cid).length == 0) revert EmptyCid();

        uint64 ts = uint64(block.timestamp);
        _records[contentHash] = Record({issuer: msg.sender, timestamp: ts, revoked: false, cid: cid});
        emit AttestationCreated(contentHash, msg.sender, cid, ts);
    }

    function revoke(bytes32 contentHash) external {
        Record storage r = _records[contentHash];
        address issuer = r.issuer;
        if (issuer == address(0)) revert NotFound(contentHash);
        if (issuer != msg.sender) revert Unauthorized(msg.sender, issuer);
        if (r.revoked) revert AlreadyRevoked(contentHash);

        r.revoked = true;
        emit AttestationRevoked(contentHash, msg.sender, uint64(block.timestamp));
    }

    function verify(bytes32 contentHash) external view returns (bool isValid, Record memory record) {
        record = _records[contentHash];
        isValid = record.issuer != address(0) && !record.revoked;
    }
}
