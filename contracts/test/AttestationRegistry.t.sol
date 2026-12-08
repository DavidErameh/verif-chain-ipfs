// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {AttestationRegistry} from "../src/AttestationRegistry.sol";
import {IAttestationRegistry} from "../src/IAttestationRegistry.sol";

contract AttestationRegistryTest is Test {
    AttestationRegistry reg;
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    bytes32 constant H = keccak256("file-bytes");
    string constant CID = "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi";

    event AttestationCreated(bytes32 indexed contentHash, address indexed issuer, string cid, uint64 timestamp);
    event AttestationRevoked(bytes32 indexed contentHash, address indexed issuer, uint64 timestamp);

    function setUp() public {
        reg = new AttestationRegistry();
    }

    function test_Register_StoresRecordAndEmits() public {
        vm.warp(1_700_000_000);
        vm.expectEmit(true, true, false, true);
        emit AttestationCreated(H, alice, CID, 1_700_000_000);
        vm.prank(alice);
        reg.register(H, CID);

        (bool ok, IAttestationRegistry.Record memory r) = reg.verify(H);
        assertTrue(ok);
        assertEq(r.issuer, alice);
        assertEq(uint256(r.timestamp), 1_700_000_000);
        assertFalse(r.revoked);
        assertEq(r.cid, CID);
    }

    function test_Register_RevertsOnDuplicate() public {
        vm.prank(alice);
        reg.register(H, CID);
        vm.expectRevert(abi.encodeWithSelector(IAttestationRegistry.AlreadyRegistered.selector, H));
        vm.prank(bob);
        reg.register(H, CID);
    }

    function test_Register_RevertsOnEmptyCid() public {
        vm.expectRevert(IAttestationRegistry.EmptyCid.selector);
        reg.register(H, "");
    }

    function test_Revoke_ByIssuer() public {
        vm.prank(alice);
        reg.register(H, CID);

        vm.expectEmit(true, true, false, true);
        emit AttestationRevoked(H, alice, uint64(block.timestamp));
        vm.prank(alice);
        reg.revoke(H);

        (bool ok, IAttestationRegistry.Record memory r) = reg.verify(H);
        assertFalse(ok);
        assertTrue(r.revoked);
    }

    function test_Revoke_RevertsForNonIssuer() public {
        vm.prank(alice);
        reg.register(H, CID);
        vm.expectRevert(abi.encodeWithSelector(IAttestationRegistry.Unauthorized.selector, bob, alice));
        vm.prank(bob);
        reg.revoke(H);
    }

    function test_Revoke_RevertsNotFound() public {
        vm.expectRevert(abi.encodeWithSelector(IAttestationRegistry.NotFound.selector, H));
        reg.revoke(H);
    }

    function test_Revoke_RevertsAlreadyRevoked() public {
        vm.startPrank(alice);
        reg.register(H, CID);
        reg.revoke(H);
        vm.expectRevert(abi.encodeWithSelector(IAttestationRegistry.AlreadyRevoked.selector, H));
        reg.revoke(H);
        vm.stopPrank();
    }

    function test_Register_BlockedAfterRevoke() public {
        vm.startPrank(alice);
        reg.register(H, CID);
        reg.revoke(H);
        vm.expectRevert(abi.encodeWithSelector(IAttestationRegistry.AlreadyRegistered.selector, H));
        reg.register(H, CID);
        vm.stopPrank();
    }

    function test_Verify_UnknownHash() public view {
        (bool ok, IAttestationRegistry.Record memory r) = reg.verify(keccak256("nope"));
        assertFalse(ok);
        assertEq(r.issuer, address(0));
    }

    function testFuzz_RegisterThenVerify(bytes32 h, address who, string memory cid) public {
        vm.assume(who != address(0));
        vm.assume(bytes(cid).length > 0);
        vm.prank(who);
        reg.register(h, cid);
        (bool ok, IAttestationRegistry.Record memory r) = reg.verify(h);
        assertTrue(ok);
        assertEq(r.issuer, who);
        assertEq(r.cid, cid);
    }

    function testFuzz_OnlyIssuerCanRevoke(bytes32 h, address attacker) public {
        vm.assume(attacker != alice);
        vm.prank(alice);
        reg.register(h, CID);
        vm.expectRevert(abi.encodeWithSelector(IAttestationRegistry.Unauthorized.selector, attacker, alice));
        vm.prank(attacker);
        reg.revoke(h);
    }
}
