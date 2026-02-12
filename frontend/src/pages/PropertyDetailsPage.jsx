import React, { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ethers } from "ethers";
import { useDapp } from "../context/DappContext";
import { formatDateTime, formatEth, parseContractError, shortAddress } from "../utils";

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const listingId = Number(id);
  const {
    address,
    isAdmin,
    isConnected,
    isRefreshing,
    isWrongNetwork,
    listings,
    purchaseShares,
    verifyAndTokenize,
    withdrawFunds,
    finalizeListing,
    setGlobalError
  } = useDapp();

  const [investEth, setInvestEth] = useState("0.01");
  const [totalShares, setTotalShares] = useState("1000");

  const listing = useMemo(() => listings.find((item) => item.id === listingId), [listingId, listings]);
  const now = Math.floor(Date.now() / 1000);

  if (!Number.isInteger(listingId) || listingId < 0) {
    return (
      <section className="grid">
        <article className="card">Invalid listing ID.</article>
      </section>
    );
  }

  if (!listing) {
    return (
      <section className="grid">
        <article className="card">Listing #{listingId} not found or not loaded yet.</article>
      </section>
    );
  }

  const isSeller = Boolean(address && address.toLowerCase() === listing.owner.toLowerCase());
  const canFinalize =
    listing.verified &&
    !listing.finalized &&
    (listing.deadline <= now || (listing.totalShares > 0 && listing.soldShares >= listing.totalShares));

  const canInvest = listing.verified && !listing.finalized && listing.deadline > now;
  const canWithdraw = isSeller && listing.finalized;
  const canAdminVerify = isAdmin && !listing.verified;
  const shareTokenReady = listing.shareToken && listing.shareToken !== ethers.ZeroAddress;

  async function submitInvest(event) {
    event.preventDefault();
    setGlobalError("");

    if (!investEth.trim()) {
      setGlobalError("Enter ETH amount.");
      return;
    }

    try {
      await purchaseShares({ listingId, ethValue: investEth.trim() });
    } catch (error) {
      setGlobalError(parseContractError(error));
    }
  }

  async function submitVerify(event) {
    event.preventDefault();
    setGlobalError("");

    const parsedShares = Number(totalShares);
    if (!Number.isInteger(parsedShares) || parsedShares <= 0) {
      setGlobalError("Total shares must be a positive integer.");
      return;
    }

    try {
      await verifyAndTokenize({ listingId, totalShares: BigInt(parsedShares) });
    } catch (error) {
      setGlobalError(parseContractError(error));
    }
  }

  return (
    <section className="grid">
      <article className="card">
        <h2>{listing.title}</h2>
        <div className="details-grid">
          <div>
            <small>Owner</small>
            <strong>{shortAddress(listing.owner)}</strong>
          </div>
          <div>
            <small>Class</small>
            <strong>{listing.classLevel}</strong>
          </div>
          <div>
            <small>Area</small>
            <strong>{listing.areaSqm} sqm</strong>
          </div>
          <div>
            <small>Deadline</small>
            <strong>{formatDateTime(listing.deadline)}</strong>
          </div>
          <div>
            <small>Status</small>
            <strong>{listing.status}</strong>
          </div>
          <div>
            <small>Verified</small>
            <strong>{listing.verified ? "Yes" : "No"}</strong>
          </div>
          <div>
            <small>Finalized</small>
            <strong>{listing.finalized ? "Yes" : "No"}</strong>
          </div>
          <div>
            <small>Estimated Price</small>
            <strong>{formatEth(listing.estimatedPriceWei)} ETH</strong>
          </div>
          <div>
            <small>Goal</small>
            <strong>{formatEth(listing.basePriceWei)} ETH</strong>
          </div>
          <div>
            <small>Raised</small>
            <strong>{formatEth(listing.raisedWei)} ETH</strong>
          </div>
          <div>
            <small>Shares</small>
            <strong>
              {listing.soldShares}/{listing.totalShares}
            </strong>
          </div>
          <div>
            <small>Share Token</small>
            <strong>{shareTokenReady ? shortAddress(listing.shareToken) : "Not minted"}</strong>
          </div>
          <div>
            <small>My Contribution</small>
            <strong>{formatEth(listing.myContributionWei)} ETH</strong>
          </div>
          <div>
            <small>My Shares</small>
            <strong>{listing.mySharesOwned.toString()}</strong>
          </div>
          <div>
            <small>My Share Token Balance</small>
            <strong>
              {listing.shareTokenBalance.toString()} {listing.shareTokenSymbol}
            </strong>
          </div>
        </div>
      </article>

      <article className="card">
        <h3>Invest</h3>
        <form className="form form--inline" onSubmit={submitInvest}>
          <label>
            ETH amount
            <input value={investEth} onChange={(event) => setInvestEth(event.target.value)} />
          </label>
          <button className="btn" type="submit" disabled={!isConnected || isWrongNetwork || !canInvest || isRefreshing}>
            Buy Shares
          </button>
        </form>
      </article>

      <article className="card">
        <h3>Campaign Actions</h3>
        <div className="actions">
          <button
            className="btn btn--soft"
            disabled={!canFinalize || isWrongNetwork || isRefreshing}
            onClick={async () => {
              try {
                await finalizeListing(listingId);
              } catch (error) {
                setGlobalError(parseContractError(error));
              }
            }}
          >
            Finalize
          </button>
          <button
            className="btn btn--soft"
            disabled={!canWithdraw || isWrongNetwork || isRefreshing}
            onClick={async () => {
              try {
                await withdrawFunds(listingId);
              } catch (error) {
                setGlobalError(parseContractError(error));
              }
            }}
          >
            Withdraw Raised ETH
          </button>
        </div>
      </article>

      {canAdminVerify ? (
        <article className="card">
          <h3>Admin: Verify & Tokenize</h3>
          <form className="form form--inline" onSubmit={submitVerify}>
            <label>
              Total shares
              <input value={totalShares} onChange={(event) => setTotalShares(event.target.value)} />
            </label>
            <button className="btn" type="submit" disabled={isWrongNetwork || isRefreshing}>
              Verify Listing
            </button>
          </form>
        </article>
      ) : null}
    </section>
  );
}
