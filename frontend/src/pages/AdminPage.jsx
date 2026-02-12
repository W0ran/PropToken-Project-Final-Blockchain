import React, { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { useDapp } from "../context/DappContext";
import { formatUnits, parseContractError } from "../utils";

export default function AdminPage() {
  const {
    isAdmin,
    listings,
    verifyAndTokenize,
    updatePriceRate,
    updateRewardRate,
    rewardRate,
    priceRates,
    rewardTokenAddress,
    setRewardToken,
    isWrongNetwork,
    isRefreshing,
    setGlobalError
  } = useDapp();

  const [sharesByListing, setSharesByListing] = useState({});
  const [classLevel, setClassLevel] = useState("1");
  const [weiPerSqm, setWeiPerSqm] = useState(priceRates[1]?.toString() || "0");
  const [rewardPerEth, setRewardPerEth] = useState(formatUnits(rewardRate, 18, 4));
  const [rewardTokenInput, setRewardTokenInput] = useState(rewardTokenAddress || "");

  const pendingListings = useMemo(() => listings.filter((listing) => !listing.verified), [listings]);

  useEffect(() => {
    setWeiPerSqm(priceRates[classLevel]?.toString() || "0");
  }, [classLevel, priceRates]);

  useEffect(() => {
    setRewardPerEth(formatUnits(rewardRate, 18, 4));
  }, [rewardRate]);

  useEffect(() => {
    setRewardTokenInput(rewardTokenAddress || "");
  }, [rewardTokenAddress]);

  async function submitVerify(listingId) {
    setGlobalError("");
    const raw = sharesByListing[listingId] || "";
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setGlobalError(`Invalid share amount for listing #${listingId}.`);
      return;
    }

    try {
      await verifyAndTokenize({ listingId, totalShares: BigInt(parsed) });
    } catch (error) {
      setGlobalError(parseContractError(error));
    }
  }

  async function submitPriceRate(event) {
    event.preventDefault();
    setGlobalError("");

    const parsedClass = Number(classLevel);
    if (![1, 2, 3].includes(parsedClass)) {
      setGlobalError("Class must be 1, 2, or 3.");
      return;
    }

    try {
      const wei = BigInt(weiPerSqm.trim());
      await updatePriceRate({ classLevel: parsedClass, weiPerSqm: wei });
    } catch {
      setGlobalError("Price rate must be an integer in wei.");
    }
  }

  async function submitRewardRate(event) {
    event.preventDefault();
    setGlobalError("");

    if (!rewardPerEth.trim()) {
      setGlobalError("Reward rate is required.");
      return;
    }

    try {
      await updateRewardRate(rewardPerEth.trim());
    } catch (error) {
      setGlobalError(parseContractError(error));
    }
  }

  async function submitRewardToken(event) {
    event.preventDefault();
    setGlobalError("");

    if (!ethers.isAddress(rewardTokenInput.trim())) {
      setGlobalError("Reward token address is invalid.");
      return;
    }

    try {
      await setRewardToken(rewardTokenInput.trim());
    } catch (error) {
      setGlobalError(parseContractError(error));
    }
  }

  if (!isAdmin) {
    return (
      <section className="grid">
        <article className="card">Admin controls are available only for the platform owner wallet.</article>
      </section>
    );
  }

  return (
    <section className="grid">
      <article className="card">
        <h2>Admin Dashboard</h2>
        <p>Verify pending listings, update pricing model, and adjust reward emission.</p>
        <div className="filters-meta">
          <span>Pending listings: {pendingListings.length}</span>
          <span>Total listings: {listings.length}</span>
        </div>
      </article>

      <article className="card">
        <h3>Pending Listings</h3>
        {pendingListings.length === 0 ? <p>No pending listings.</p> : null}
        {pendingListings.map((listing) => (
          <div key={listing.id} className="admin-row">
            <div>
              <strong>
                #{listing.id} - {listing.title}
              </strong>
              <small>
                {listing.areaSqm} sqm, class {listing.classLevel}, deadline {new Date(listing.deadline * 1000).toLocaleString()}
              </small>
            </div>
            <div className="admin-row__actions">
              <input
                placeholder="Total shares"
                value={sharesByListing[listing.id] || ""}
                onChange={(event) =>
                  setSharesByListing((prev) => ({ ...prev, [listing.id]: event.target.value }))
                }
              />
              <button
                className="btn btn--tiny"
                disabled={isWrongNetwork || isRefreshing}
                onClick={() => submitVerify(listing.id)}
              >
                Verify & Tokenize
              </button>
            </div>
          </div>
        ))}
      </article>

      <article className="card">
        <h3>Set Price Rate (Wei/Sqm)</h3>
        <form className="form form--inline" onSubmit={submitPriceRate}>
          <label>
            Class
            <select
              value={classLevel}
              onChange={(event) => {
                const newClass = event.target.value;
                setClassLevel(newClass);
                setWeiPerSqm(priceRates[newClass]?.toString() || "0");
              }}
            >
              <option value="1">Class 1</option>
              <option value="2">Class 2</option>
              <option value="3">Class 3</option>
            </select>
          </label>
          <label>
            Wei per sqm
            <input value={weiPerSqm} onChange={(event) => setWeiPerSqm(event.target.value)} />
          </label>
          <button className="btn" type="submit" disabled={isWrongNetwork || isRefreshing}>
            Update Price Rate
          </button>
        </form>
      </article>

      <article className="card">
        <h3>Set Reward Rate</h3>
        <form className="form form--inline" onSubmit={submitRewardRate}>
          <label>
            Tokens per ETH
            <input value={rewardPerEth} onChange={(event) => setRewardPerEth(event.target.value)} />
          </label>
          <button className="btn" type="submit" disabled={isWrongNetwork || isRefreshing}>
            Update Reward Rate
          </button>
        </form>
      </article>

      <article className="card">
        <h3>Set Reward Token Address</h3>
        <form className="form form--inline" onSubmit={submitRewardToken}>
          <label>
            Reward token address
            <input value={rewardTokenInput} onChange={(event) => setRewardTokenInput(event.target.value)} />
          </label>
          <button className="btn btn--soft" type="submit" disabled={isWrongNetwork || isRefreshing}>
            Set Reward Token
          </button>
        </form>
      </article>
    </section>
  );
}
