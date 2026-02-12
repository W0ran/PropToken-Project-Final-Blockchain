import React from "react";
import { Link } from "react-router-dom";
import { useDapp } from "../context/DappContext";
import { formatUnits } from "../utils";

export default function LandingPage() {
  const { connectWallet, rewardRate, rewardTokenSymbol, priceRates } = useDapp();

  return (
    <section className="grid">
      <article className="card hero-card">
        <h2>Tokenized real-estate crowdfunding</h2>
        <p>
          Property owners create listings with area, class and deadline. Platform admin verifies each listing
          and deploys a dedicated ERC-20 share token (whole shares only). Investors fund with test ETH and
          receive both property shares and global reward tokens.
        </p>

        <div className="actions">
          <Link className="btn" to="/marketplace">
            Browse Properties
          </Link>
          <Link className="btn btn--soft" to="/create">
            List Property
          </Link>
          <button className="btn btn--soft" onClick={() => connectWallet(true)}>
            Connect Wallet
          </button>
        </div>

        <div className="kpi-row">
          <div>
            <strong>Per-property token</strong>
            <span>Dedicated ERC-20 share token per listing</span>
          </div>
          <div>
            <strong>Global reward token</strong>
            <span>Single REW token for every investment</span>
          </div>
          <div>
            <strong>On-chain pricing</strong>
            <span>Area x class rate set by admin</span>
          </div>
        </div>
      </article>

      <article className="card">
        <h3>Protocol Parameters</h3>
        <ul className="plain-list">
          <li>
            Reward rate: {formatUnits(rewardRate, 18, 2)} {rewardTokenSymbol} / ETH
          </li>
          <li>Class 1 price per sqm: {priceRates[1].toString()} wei</li>
          <li>Class 2 price per sqm: {priceRates[2].toString()} wei</li>
          <li>Class 3 price per sqm: {priceRates[3].toString()} wei</li>
        </ul>
      </article>
    </section>
  );
}
