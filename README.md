# verif-chain-ipfs

On-chain file attestation with IPFS anchoring: pick a file, hash it locally with SHA-256, pin it to IPFS, and register the `(hash, CID)` pair on a gas-efficient Sepolia registry. Anyone can later verify a file without a wallet and get **Verified**, **Revoked**, or **Not found: file was altered or never attested**.

![ci](https://github.com/DavidErameh/verif-chain-ipfs/actions/workflows/ci.yml/badge.svg)

**Live contract (Sepolia):** _pending deployment_ (`0x...`)

## Architecture

```mermaid
flowchart LR
  U[Issuer] -->|select file| UI[React App]
  UI -->|SHA-256 in browser| H[(bytes32 hash)]
  UI -->|pinFileToIPFS| P[Pinata / IPFS]
  P -->|CIDv1| UI
  UI -->|register hash, cid| R[(AttestationRegistry<br/>Sepolia)]
  V[Anyone, no wallet] -->|drop file| UI
  UI -->|verify hash via viem RPC read| R
  R -->|Record| UI
  UI -->|link| G[IPFS gateway]
  CLI[CLI verify.ts] -->|verify hash via RPC| R
```

```mermaid
sequenceDiagram
  participant I as Issuer
  participant A as App
  participant P as Pinata
  participant C as Registry (Sepolia)
  participant V as Verifier
  I->>A: choose file
  A->>A: sha256(file) -> 0x..32 bytes
  A->>P: POST pinFileToIPFS (cidVersion 1)
  P-->>A: IpfsHash (CIDv1)
  A->>C: register(hash, cid)
  C-->>A: AttestationCreated event
  V->>A: drop file on Verify tab
  A->>A: sha256(file)
  A->>C: verify(hash) [eth_call]
  C-->>A: (isValid, Record)
  A-->>V: VERIFIED / REVOKED / NOT FOUND
```

## Quickstart

Prerequisites: Foundry, Node.js >= 20.

```bash
git clone --recursive https://github.com/DavidErameh/verif-chain-ipfs.git
cd verif-chain-ipfs

# Contracts
forge build
forge test

# CLI
cd cli && npm ci && cd ..
REGISTRY_ADDRESS=0x... SEPOLIA_RPC_URL=https://... npx --prefix cli tsx cli/verify.ts README.md

# Web app
cd app && npm ci && npm run dev
```

The app reads its configuration from `app/.env.local`:

```bash
VITE_REGISTRY_ADDRESS=0x...
VITE_SEPOLIA_RPC_URL=https://...   # optional; defaults to a public RPC
VITE_PINATA_JWT=                     # optional; pinning is disabled when empty
```

## Gas report

From `forge test --gas-report` (Solc 0.8.24, optimizer 200 runs, Cancun):

| AttestationRegistry | Value |
|---|---|
| Deployment cost | 453,573 gas |
| Deployment size | 1,880 bytes |

| Function | Min | Avg | Median | Max | # Calls |
|---|---|---|---|---|---|
| `register` | 24,555 | 103,711 | 115,892 | 138,809 | 523 |
| `revoke` | 23,766 | 24,117 | 24,150 | 29,049 | 263 |
| `verify` | 5,677 | 7,988 | 5,950 | 12,480 | 260 |

Coverage of `AttestationRegistry.sol` (via `forge coverage --ir-minimum --report summary`): **100.00% lines (17/17), 100.00% statements (18/18), 100.00% branches (5/5), 100.00% functions (3/3)** (`73.91%` total lines including `Deploy.s.sol`).

### Verified Test Metrics

- **Unit tests:** `9` passing
- **Fuzz tests:** `2` passing (`1,000` runs each)
- **Invariant tests:** `0`

## Gas optimization notes

- The `Record` struct packs `issuer` (20 bytes), `timestamp` (8 bytes) and `revoked` (1 byte) into a single storage slot; only `cid` spills to a second slot.
- `cid` is `calldata`, avoiding an extra memory copy.
- Custom errors instead of revert strings keep revert paths cheap and the bytecode small.
- `register` performs a single SSTORE of the struct.
- `revoke` flips one byte in an already-warm slot.

## Design decisions and limits

- **Revoked hashes cannot be re-registered.** Once a hash is attested, `register` reverts with `AlreadyRegistered` forever, even after revocation. This is the simplest correct behavior; revocation is permanent.
- **Tampered vs. never attested is indistinguishable.** The registry stores file hashes only. A modified file simply has a different hash and therefore appears as `NOT FOUND: file was altered or never attested`. The UI states this explicitly instead of guessing.
- **The Pinata JWT lives in the browser.** `VITE_PINATA_JWT` is bundled into the client. This is demo-grade; a production deployment should issue signed upload URLs from a server so the JWT never reaches the browser. Use an upload-only key scoped to `pinFileToIPFS`.
- **No wallet on the Verify tab.** Verification uses a plain viem public client over RPC. Only `register` needs a wallet.
- **`metadataURI` is deliberately dropped.** The on-chain interface is `register(bytes32 contentHash, string calldata cid)`.

## Repository layout

```text
contracts/   Foundry sources, tests and deploy script
app/         Vite + React + TypeScript web app (viem)
cli/         Node verification CLI (viem)
scripts/     sync-abi.mjs, generates app/src/lib/abi.ts and cli/abi.ts
```

## Demo

_Pending: `docs/demo.gif` recorded after the Sepolia deployment._
