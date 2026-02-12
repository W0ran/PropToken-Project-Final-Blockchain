import React from "react";
import { useDapp } from "../context/DappContext";
import { getExplorerTxLink } from "../utils";

export default function TxStatus() {
  const { txStatus, chainId, setTxStatus } = useDapp();

  if (txStatus.state === "idle") {
    return null;
  }

  const explorerUrl = getExplorerTxLink(chainId, txStatus.hash);

  return (
    <div className={`tx-toast tx-toast--${txStatus.state}`}>
      <div className="tx-toast__content">
        <strong>{txStatus.label}</strong>
        {txStatus.state === "pending" ? <span>Transaction pending...</span> : null}
        {txStatus.state === "success" ? <span>Transaction confirmed.</span> : null}
        {txStatus.state === "error" ? <span>{txStatus.error}</span> : null}
        {explorerUrl ? (
          <a href={explorerUrl} target="_blank" rel="noreferrer">
            View on explorer
          </a>
        ) : null}
      </div>
      <button
        className="btn btn--tiny btn--soft"
        onClick={() => setTxStatus({ state: "idle", label: "", hash: "", error: "" })}
      >
        Close
      </button>
    </div>
  );
}
