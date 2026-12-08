/// <reference types="vite/client" />
import type { EIP1193Provider } from "viem";

declare global {
  interface ImportMetaEnv {
    readonly VITE_REGISTRY_ADDRESS: string;
    readonly VITE_SEPOLIA_RPC_URL?: string;
    readonly VITE_PINATA_JWT: string;
  }
  interface Window {
    ethereum?: EIP1193Provider;
  }
}
