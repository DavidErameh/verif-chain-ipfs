import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createPublicClient, http, zeroAddress, type Address, type Hex } from "viem";
import { sepolia } from "viem/chains";
import { registryAbi } from "./abi.js";

const file = process.argv[2];
const registry = process.env.REGISTRY_ADDRESS as Address | undefined;
if (!file || !registry) {
  console.error("Usage: REGISTRY_ADDRESS=0x... [SEPOLIA_RPC_URL=...] npx tsx verify.ts <file>");
  process.exit(2);
}

const hash = `0x${createHash("sha256").update(await readFile(file)).digest("hex")}` as Hex;
const client = createPublicClient({ chain: sepolia, transport: http(process.env.SEPOLIA_RPC_URL) });
const [, record] = await client.readContract({
  address: registry,
  abi: registryAbi,
  functionName: "verify",
  args: [hash],
});

console.log(`sha256: ${hash}`);
if (record.issuer === zeroAddress) {
  console.log("NOT FOUND: file was altered or never attested");
  process.exit(1);
}
console.log(record.revoked ? "REVOKED" : "VERIFIED");
console.log(`issuer:    ${record.issuer}`);
console.log(`timestamp: ${new Date(Number(record.timestamp) * 1000).toISOString()}`);
console.log(`ipfs:      https://ipfs.io/ipfs/${record.cid}`);
process.exit(record.revoked ? 3 : 0);
