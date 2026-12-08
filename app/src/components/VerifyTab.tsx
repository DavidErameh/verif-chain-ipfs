import { useRef, useState } from "react";
import type { Hex } from "viem";
import { sha256File } from "../lib/hash";
import { verifyHash, type VerifyResult } from "../lib/chain";

export function VerifyTab() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [fileName, setFileName] = useState<string>();
  const [hash, setHash] = useState<Hex>();
  const [result, setResult] = useState<VerifyResult>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function handleFile(file: File) {
    setFileName(file.name);
    setResult(undefined);
    setError(undefined);
    setBusy(true);
    try {
      const h = await sha256File(file);
      setHash(h);
      setResult(await verifyHash(h));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function onDrop(ev: React.DragEvent<HTMLDivElement>) {
    ev.preventDefault();
    setOver(false);
    const file = ev.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  return (
    <section>
      <h2 className="section-title">Verify a file</h2>
      <p className="hint">
        Drop any file. It is hashed in your browser and checked against the Sepolia registry. No wallet
        needed.
      </p>

      <div
        className={over ? "drop over" : "drop"}
        onClick={() => inputRef.current?.click()}
        onDragOver={(ev) => {
          ev.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " ") inputRef.current?.click();
        }}
      >
        Drop a file here, or click to choose one
        <input
          ref={inputRef}
          className="file-input"
          type="file"
          onChange={(ev) => {
            const file = ev.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
      </div>

      {fileName && <div className="file-name">{fileName}</div>}
      {hash && <div className="hash">sha256: {hash}</div>}

      {busy && <p className="spinner">Hashing and querying the registry…</p>}
      {error && <p className="error">{error}</p>}

      {result && !busy && (
        <div className="result">
          {result.status === "VERIFIED" && <span className="badge verified">Verified</span>}
          {result.status === "REVOKED" && <span className="badge revoked">Revoked</span>}
          {result.status === "NOT_FOUND" && (
            <span className="badge notfound">Not found: altered or never attested</span>
          )}

          {result.status !== "NOT_FOUND" && (
            <dl>
              <dt>Issuer</dt>
              <dd className="mono">{result.issuer}</dd>
              <dt>Timestamp</dt>
              <dd>{new Date(Number(result.timestamp) * 1000).toISOString()}</dd>
              <dt>CID</dt>
              <dd className="mono">{result.cid}</dd>
              <dt>IPFS</dt>
              <dd>
                <a href={`https://ipfs.io/ipfs/${result.cid}`} target="_blank" rel="noreferrer">
                  https://ipfs.io/ipfs/{result.cid}
                </a>
              </dd>
            </dl>
          )}
        </div>
      )}
    </section>
  );
}
