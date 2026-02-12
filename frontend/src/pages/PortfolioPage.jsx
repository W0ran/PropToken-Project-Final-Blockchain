import React, { useMemo } from "react";
import ListingCard from "../components/ListingCard";
import { useDapp } from "../context/DappContext";
import { formatEth, formatUnits } from "../utils";

export default function PortfolioPage() {
  const { address, listings, rewardTokenBalance, rewardTokenDecimals, rewardTokenSymbol } = useDapp();

  const portfolioListings = useMemo(() => {
    if (!address) {
      return [];
    }
    return listings.filter(
      (listing) =>
        listing.verified && (listing.myContributionWei > 0n || listing.shareTokenBalance > 0n || listing.mySharesOwned > 0n)
    );
  }, [address, listings]);

  return (
    <section className="grid">
      <article className="card">
        <h2>Portfolio</h2>
        <p>Your personal positions across all verified properties.</p>
        <div className="filters-meta">
          <span>Active positions: {portfolioListings.length}</span>
          <span>Wallet linked: {address ? "Yes" : "No"}</span>
        </div>
        <p>
          Reward token balance:{" "}
          <strong>
            {formatUnits(rewardTokenBalance, rewardTokenDecimals, 4)} {rewardTokenSymbol}
          </strong>
        </p>
      </article>

      {!address ? (
        <article className="card empty">Connect wallet to load portfolio.</article>
      ) : null}

      {address && portfolioListings.length === 0 ? (
        <article className="card empty">No investments found yet.</article>
      ) : null}

      {portfolioListings.map((listing) => (
        <ListingCard
          key={listing.id}
          listing={listing}
          extra={
            <div className="portfolio-inline">
              <span>Contribution: {formatEth(listing.myContributionWei)} ETH</span>
              <span>
                Shares Balance: {listing.shareTokenBalance.toString()} {listing.shareTokenSymbol}
              </span>
            </div>
          }
        />
      ))}
    </section>
  );
}
