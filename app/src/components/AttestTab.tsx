import { useRef, useState } from "react";
import type { Hex } from "viem";
import { sha256File } from "../lib/hash";
import { gatewayUrl, pinFile } from "../lib/pinata";
import { registerOnChain } from "../lib/chain";

type Stage = "idle" | "hashed" | "pinned" | "sent" | "confirmed" | "error";

const PINATA_JWT = import.meta.env.VITE_PINATA_JWT;

export function AttestTab() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [hash, setHash] = useState<Hex>();
  const [cid, setCid] = useState<string>();
  const [txHash, setTxHash] = useState<Hex>();
  const [stage, setStage] = useState<Stage>("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  function reset() {
    setFile(undefined);
    setHash(undefined);
    setCid(undefined);
    setTxHash(undefined);
    setStage("idle");
    setError(undefined);
  }

  async function onSelect(f: File) {
    reset();
    setFile(f);
    setBusy(true);
    try {
      const h = await sha256File(f);
      setHash(h);
      setStage("hashed");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("error");
    } finally {
      setBusy(false);
    }
  }

  async function onPin() {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    try {
      const pinned = await pinFile(file, PINATA_JWT);
      setCid(pinned);
      setStage("pinned");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("error");
    } finally {
      setBusy(false);
    }
  }

  async function onRegister() {
    if (!hash || !cid) return;
    setBusy(true);
    setError(undefined);
    try {
      const tx = await registerOnChain(hash, cid);
      setTxHash(tx);
      setStage("confirmed");
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (message.includes("AlreadyRegistered")) {
        setError("This file hash is already attested");
      } else if (message.includes("User rejected") || message.includes("user rejected")) {
        setError("Transaction rejected in wallet");
      } else {
        setError(message);
      }
      setStage("error");
    } finally {
      setBusy(false);
    }
  }

  const canPin = Boolean(file) && stage === "hashed" && Boolean(PINATA_JWT);
  const canRegister = stage === "pinned" && Boolean(hash && cid);

  return (
    <section>
      <h2 className="section-title">Attest a file</h2>
      <p className="hint">
        Hash locally, pin to IPFS with Pinata, then register the SHA-256 and CID on Sepolia.
      </p>

      {!PINATA_JWT && (
        <div className="notice">
          Pinata is not configured (VITE_PINATA_JWT is empty). Pinning is disabled; you can still hash the
          file.
        </div>
      )}

      <div
        className="drop"
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " ") inputRef.current?.click();
        }}
      >
        Choose a file to attest
        <input
          ref={inputRef}
          className="file-input"
          type="file"
          onChange={(ev) => {
            const f = ev.target.files?.[0];
            if (f) void onSelect(f);
          }}
        />
      </div>

      {file && <div className="file-name">{file.name}</div>}
      {hash && <div className="hash">sha256: {hash}</div>}

      {hash && (
        <div className="step">
          <div className="status">
            <button className="primary" onClick={() => void onPin()} disabled={!canPin || busy}>
              {stage === "pinned" || stage === "confirmed" ? "Pinned" : "Pin to IPFS"}
            </button>
            {cid && (
              <a href={gatewayUrl(cid)} target="_blank" rel="noreferrer">
                {cid}
              </a>
            )}
          </div>
        </div>
      )}

      {cid && (
        <div className="step">
          <div className="status">
            <button className="primary" onClick={() => void onRegister()} disabled={!canRegister || busy}>
              {stage === "confirmed" ? "Registered" : "Register on-chain"}
            </button>
            {txHash && (
              <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noreferrer">
                View transaction
              </a>
            )}
          </div>
        </div>
      )}

      {busy && <p className="spinner">Working…</p>}
      {error && <p className="error">{error}</p>}
      {stage === "confirmed" && (
        <p style={{ color: "var(--green)", marginTop: 16 }}>Attestation confirmed on Sepolia.</p>
      )}
    </section>
  );
}
