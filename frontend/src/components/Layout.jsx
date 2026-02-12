import React from "react";
import Navbar from "./Navbar";
import TxStatus from "./TxStatus";
import { useDapp } from "../context/DappContext";
import { SEPOLIA_CHAIN_ID, CHAIN_LABELS } from "../config";
import { getExplorerAddressLink } from "../utils";

export default function Layout({ children }) {
  const {
    chainId,
    targetChainId,
    globalError,
    isWrongNetwork,
    platformAddress,
    setPlatformAddress,
    isPlatformAddressValid,
    rewardTokenAddress,
    switchToTargetNetwork
  } = useDapp();
  const rewardExplorerUrl = getExplorerAddressLink(chainId || SEPOLIA_CHAIN_ID, rewardTokenAddress);
  const targetChainName = CHAIN_LABELS[targetChainId] || `Chain ${targetChainId}`;

  return (
    <div className="page">
      <div className="background-orb background-orb--one" />
      <div className="background-orb background-orb--two" />

      <Navbar />

      <div className="layout-stack">
        {isWrongNetwork ? (
          <div className="banner banner--warning">
            Wrong network detected (current chain ID: {chainId}). Switch to {targetChainName} ({targetChainId})
            to use the app.
            <button className="btn btn--tiny" onClick={switchToTargetNetwork}>
              Switch Network
            </button>
          </div>
        ) : null}

        {globalError ? <div className="banner banner--error">{globalError}</div> : null}

        <section className="panel platform-panel">
          <div className="platform-panel__head">
            <h3>Contract Configuration</h3>
            <span className={`address-indicator ${isPlatformAddressValid ? "address-indicator--ok" : ""}`}>
              {isPlatformAddressValid ? "Valid address" : "Address required"}
            </span>
          </div>
          <label htmlFor="platformAddress">Platform contract address</label>
          <input
            id="platformAddress"
            type="text"
            value={platformAddress}
            placeholder="0x..."
            onChange={(event) => setPlatformAddress(event.target.value.trim())}
          />
          <small>{isPlatformAddressValid ? "Address format looks valid." : "Set a valid contract address."}</small>
          {rewardTokenAddress ? (
            <small>
              RewardToken:{" "}
              {rewardExplorerUrl ? (
                <a href={rewardExplorerUrl} target="_blank" rel="noreferrer">
                  {rewardTokenAddress}
                </a>
              ) : (
                rewardTokenAddress
              )}
            </small>
          ) : null}
        </section>

        <main className="content">{children}</main>
      </div>
      <TxStatus />
    </div>
  );
}
