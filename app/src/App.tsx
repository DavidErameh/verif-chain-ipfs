import { useState } from "react";
import { AttestTab } from "./components/AttestTab";
import { VerifyTab } from "./components/VerifyTab";
import { REGISTRY } from "./lib/chain";
import "./App.css";

type Tab = "attest" | "verify";

export default function App() {
  const [tab, setTab] = useState<Tab>("verify");

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>verif-chain-ipfs</h1>
          <p className="subtitle">On-chain file attestation with IPFS anchoring</p>
        </div>
        <div className="registry">
          <span className="label">Registry (Sepolia)</span>
          <a
            href={`https://sepolia.etherscan.io/address/${REGISTRY}`}
            target="_blank"
            rel="noreferrer"
            className="mono"
          >
            {REGISTRY}
          </a>
        </div>
      </header>

      <nav className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === "verify"}
          className={tab === "verify" ? "tab active" : "tab"}
          onClick={() => setTab("verify")}
        >
          Verify
        </button>
        <button
          role="tab"
          aria-selected={tab === "attest"}
          className={tab === "attest" ? "tab active" : "tab"}
          onClick={() => setTab("attest")}
        >
          Attest
        </button>
      </nav>

      <main className="panel">{tab === "verify" ? <VerifyTab /> : <AttestTab />}</main>

      <footer className="footer">
        Hash registry on Sepolia. A hash registry cannot distinguish an altered file from one that was
        never attested.
      </footer>
    </div>
  );
}
