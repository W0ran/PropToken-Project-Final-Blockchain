import React, { useEffect, useMemo, useState } from "react";
import { useDapp } from "../context/DappContext";
import { formatEth, parseContractError, toUnixSecondsFromLocalDatetime, unixToDatetimeLocal } from "../utils";

function defaultDeadlineLocal() {
  const unix = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
  return unixToDatetimeLocal(unix);
}

export default function CreateListingPage() {
  const { createListing, estimatePrice, isConnected, isWrongNetwork, isRefreshing, setGlobalError } = useDapp();

  const [title, setTitle] = useState("");
  const [areaSqm, setAreaSqm] = useState("70");
  const [classLevel, setClassLevel] = useState("2");
  const [deadline, setDeadline] = useState(defaultDeadlineLocal);
  const [estimatedWei, setEstimatedWei] = useState(0n);
  const [loadingEstimate, setLoadingEstimate] = useState(false);

  const deadlineUnix = useMemo(() => toUnixSecondsFromLocalDatetime(deadline), [deadline]);

  useEffect(() => {
    let ignore = false;

    async function loadEstimate() {
      const area = Number(areaSqm);
      const clazz = Number(classLevel);
      if (!Number.isFinite(area) || area <= 0 || ![1, 2, 3].includes(clazz)) {
        setEstimatedWei(0n);
        return;
      }

      try {
        setLoadingEstimate(true);
        const value = await estimatePrice({ areaSqm: BigInt(Math.floor(area)), classLevel: clazz });
        if (!ignore) {
          setEstimatedWei(value);
        }
      } catch {
        if (!ignore) {
          setEstimatedWei(0n);
        }
      } finally {
        if (!ignore) {
          setLoadingEstimate(false);
        }
      }
    }

    loadEstimate();
    return () => {
      ignore = true;
    };
  }, [areaSqm, classLevel, estimatePrice]);

  async function onSubmit(event) {
    event.preventDefault();
    setGlobalError("");

    const area = Number(areaSqm);
    const clazz = Number(classLevel);

    if (!title.trim()) {
      setGlobalError("Title is required.");
      return;
    }
    if (!Number.isFinite(area) || area <= 0) {
      setGlobalError("Area must be a positive number.");
      return;
    }
    if (![1, 2, 3].includes(clazz)) {
      setGlobalError("Class must be 1, 2, or 3.");
      return;
    }
    if (deadlineUnix <= Math.floor(Date.now() / 1000)) {
      setGlobalError("Deadline must be in the future.");
      return;
    }

    try {
      await createListing({
        title: title.trim(),
        areaSqm: BigInt(Math.floor(area)),
        classLevel: clazz,
        deadline: BigInt(deadlineUnix)
      });

      setTitle("");
    } catch (error) {
      setGlobalError(parseContractError(error));
    }
  }

  return (
    <section className="grid">
      <article className="card">
        <h2>Create Listing</h2>
        <p>Submit a property to the platform for admin verification and share-token creation.</p>

        <form className="form" onSubmit={onSubmit}>
          <label>
            Title
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="City center flat" />
          </label>

          <label>
            Area (sqm)
            <input
              value={areaSqm}
              onChange={(event) => setAreaSqm(event.target.value)}
              inputMode="numeric"
              placeholder="70"
            />
          </label>

          <label>
            Class level
            <select value={classLevel} onChange={(event) => setClassLevel(event.target.value)}>
              <option value="1">Class 1</option>
              <option value="2">Class 2</option>
              <option value="3">Class 3</option>
            </select>
          </label>

          <label>
            Deadline
            <input type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
          </label>

          <div className="estimate">
            <span>On-chain estimated price:</span>
            <strong>{loadingEstimate ? "Loading..." : `${formatEth(estimatedWei)} ETH`}</strong>
          </div>

          <button className="btn" type="submit" disabled={!isConnected || isWrongNetwork || isRefreshing}>
            Create Listing
          </button>
        </form>
      </article>

      <article className="card">
        <h3>How listing verification works</h3>
        <ul className="plain-list">
          <li>You submit property metadata (title, area, class, deadline).</li>
          <li>Admin verifies listing and tokenizes into capped property shares.</li>
          <li>Goal is calculated on-chain from `areaSqm * pricePerSqmWei[class]`.</li>
          <li>Investors buy with ETH and receive both shares + REW rewards.</li>
        </ul>
      </article>
    </section>
  );
}
