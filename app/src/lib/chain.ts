import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  zeroAddress,
  type Address,
  type Hex,
} from "viem";
import { sepolia } from "viem/chains";
import { registryAbi } from "./abi";

export const REGISTRY = import.meta.env.VITE_REGISTRY_ADDRESS as Address;

export const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(import.meta.env.VITE_SEPOLIA_RPC_URL || undefined),
});

export type VerifyStatus = "VERIFIED" | "REVOKED" | "NOT_FOUND";
export interface VerifyResult {
  status: VerifyStatus;
  issuer?: Address;
  timestamp?: number; // unix seconds
  cid?: string;
}

export async function verifyHash(hash: Hex): Promise<VerifyResult> {
  const [, record] = await publicClient.readContract({
    address: REGISTRY,
    abi: registryAbi,
    functionName: "verify",
    args: [hash],
  });
  if (record.issuer === zeroAddress) return { status: "NOT_FOUND" };
  return {
    status: record.revoked ? "REVOKED" : "VERIFIED",
    issuer: record.issuer,
    timestamp: Number(record.timestamp),
    cid: record.cid,
  };
}

export async function registerOnChain(hash: Hex, cid: string): Promise<Hex> {
  if (!window.ethereum) throw new Error("No browser wallet found (install MetaMask).");
  const wallet = createWalletClient({ chain: sepolia, transport: custom(window.ethereum) });
  const [account] = await wallet.requestAddresses();
  await wallet.switchChain({ id: sepolia.id });
  const txHash = await wallet.writeContract({
    account,
    address: REGISTRY,
    abi: registryAbi,
    functionName: "register",
    args: [hash, cid],
  });
  await publicClient.waitForTransactionReceipt({ hash: txHash });
  return txHash;
}
