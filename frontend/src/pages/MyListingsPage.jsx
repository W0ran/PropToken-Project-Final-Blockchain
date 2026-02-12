import React, { useMemo } from "react";
import ListingCard from "../components/ListingCard";
import { useDapp } from "../context/DappContext";
import { parseContractError } from "../utils";

export default function MyListingsPage() {
  const { address, listings, withdrawFunds, finalizeListing, isWrongNetwork, isRefreshing, setGlobalError } =
    useDapp();
  const now = Math.floor(Date.now() / 1000);

  const mine = useMemo(() => {
    if (!address) {
      return [];
    }
    return listings.filter((listing) => listing.owner.toLowerCase() === address.toLowerCase());
  }, [address, listings]);
  const finalizedCount = mine.filter((item) => item.finalized).length;

  return (
    <section className="grid">
      <article className="card">
        <h2>My Listings</h2>
        <p>Track listings you created, finalize when needed, and withdraw raised ETH after finalization.</p>
        <div className="filters-meta">
          <span>My listings: {mine.length}</span>
          <span>Finalized: {finalizedCount}</span>
        </div>
      </article>

      {!address ? <article className="card empty">Connect wallet to view your listings.</article> : null}

      {address && mine.length === 0 ? <article className="card empty">No listings created yet.</article> : null}

      {mine.map((listing) => {
        const canFinalize =
          listing.verified &&
          !listing.finalized &&
          (listing.deadline <= now || (listing.totalShares > 0 && listing.soldShares >= listing.totalShares));
        const canWithdraw = listing.finalized;

        return (
          <ListingCard
            key={listing.id}
            listing={listing}
            extra={
              <div className="actions">
                <button
                  className="btn btn--tiny btn--soft"
                  disabled={!canFinalize || isWrongNetwork || isRefreshing}
                  onClick={async () => {
                    try {
                      await finalizeListing(listing.id);
                    } catch (error) {
                      setGlobalError(parseContractError(error));
                    }
                  }}
                >
                  Finalize
                </button>
                <button
                  className="btn btn--tiny btn--soft"
                  disabled={!canWithdraw || isWrongNetwork || isRefreshing}
                  onClick={async () => {
                    try {
                      await withdrawFunds(listing.id);
                    } catch (error) {
                      setGlobalError(parseContractError(error));
                    }
                  }}
                >
                  Withdraw
                </button>
              </div>
            }
          />
        );
      })}
    </section>
  );
}
