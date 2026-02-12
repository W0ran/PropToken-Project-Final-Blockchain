import React from "react";
import { Link } from "react-router-dom";
import { ethers } from "ethers";
import { formatDateTime, formatEth, shortAddress } from "../utils";

export default function ListingCard({ listing, extra }) {
  const isShareTokenReady = listing.shareToken && listing.shareToken !== ethers.ZeroAddress;

  return (
    <article className="card listing-card">
      <div className="listing-card__header">
        <div>
          <h3>{listing.title || `Property #${listing.id}`}</h3>
          <p>
            ID #{listing.id} | Owner {shortAddress(listing.owner)}
          </p>
        </div>
        <span className={`status-pill status-pill--${listing.status.toLowerCase()}`}>{listing.status}</span>
      </div>

      <div className="listing-card__meta">
        <span>{listing.areaSqm} sqm</span>
        <span>Class {listing.classLevel}</span>
        <span>Deadline: {formatDateTime(listing.deadline)}</span>
      </div>

      <div className="progress">
        <div className="progress__track">
          <div className="progress__fill" style={{ width: `${listing.progressPercent.toFixed(2)}%` }} />
        </div>
        <span>{listing.progressPercent.toFixed(2)}%</span>
      </div>

      <div className="listing-card__grid">
        <div>
          <small>Goal</small>
          <strong>{formatEth(listing.basePriceWei)} ETH</strong>
        </div>
        <div>
          <small>Raised</small>
          <strong>{formatEth(listing.raisedWei)} ETH</strong>
        </div>
        <div>
          <small>Sold Shares</small>
          <strong>
            {listing.soldShares}/{listing.totalShares}
          </strong>
        </div>
        <div>
          <small>Share Token</small>
          <strong>{isShareTokenReady ? shortAddress(listing.shareToken) : "Not minted"}</strong>
        </div>
        <div>
          <small>My Token Balance</small>
          <strong>
            {listing.shareTokenBalance?.toString() || "0"} {listing.shareTokenSymbol || ""}
          </strong>
        </div>
      </div>

      <div className="listing-card__footer">
        <Link className="btn btn--soft" to={`/property/${listing.id}`}>
          View Details
        </Link>
        {extra}
      </div>
    </article>
  );
}
