import React, { useMemo, useState } from "react";
import { ethers } from "ethers";
import ListingCard from "../components/ListingCard";
import CustomSelect from "../components/CustomSelect";
import { useDapp } from "../context/DappContext";

const CLASS_OPTIONS = [
  { value: "all", label: "All Classes" },
  { value: "1", label: "Class 1" },
  { value: "2", label: "Class 2" },
  { value: "3", label: "Class 3" }
];

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Verified", label: "Verified" },
  { value: "Funding", label: "Funding" },
  { value: "Finalized", label: "Finalized" }
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "priceAsc", label: "Price: low to high" },
  { value: "priceDesc", label: "Price: high to low" },
  { value: "deadlineAsc", label: "Closest deadline" },
  { value: "progressDesc", label: "Most funded" }
];

export default function MarketplacePage() {
  const { listings } = useDapp();
  const [showSearchSettings, setShowSearchSettings] = useState(false);
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [minGoal, setMinGoal] = useState("");
  const [maxGoal, setMaxGoal] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState("newest");

  const parsedMinGoal = Number.parseFloat(minGoal);
  const parsedMaxGoal = Number.parseFloat(maxGoal);
  const hasMinGoal = Number.isFinite(parsedMinGoal) && parsedMinGoal >= 0;
  const hasMaxGoal = Number.isFinite(parsedMaxGoal) && parsedMaxGoal >= 0;
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    const rows = listings
      .map((listing) => ({
        ...listing,
        goalEth: Number.parseFloat(ethers.formatEther(listing.basePriceWei || 0n))
      }))
      .filter((listing) => {
        if (normalizedQuery) {
          const composite = `${listing.id} ${listing.title} ${listing.owner}`.toLowerCase();
          if (!composite.includes(normalizedQuery)) {
            return false;
          }
        }

        if (hasMinGoal && listing.goalEth < parsedMinGoal) {
          return false;
        }
        if (hasMaxGoal && listing.goalEth > parsedMaxGoal) {
          return false;
        }

        if (onlyAvailable && (!listing.verified || listing.finalized)) {
          return false;
        }

        if (classFilter !== "all" && Number(classFilter) !== listing.classLevel) {
          return false;
        }
        if (statusFilter !== "all" && statusFilter !== listing.status) {
          return false;
        }
        return true;
      });

    rows.sort((a, b) => {
      if (sortBy === "priceAsc") {
        return a.goalEth - b.goalEth;
      }
      if (sortBy === "priceDesc") {
        return b.goalEth - a.goalEth;
      }
      if (sortBy === "deadlineAsc") {
        return a.deadline - b.deadline;
      }
      if (sortBy === "progressDesc") {
        return b.progressPercent - a.progressPercent;
      }
      return b.id - a.id;
    });

    return rows;
  }, [
    classFilter,
    hasMaxGoal,
    hasMinGoal,
    listings,
    normalizedQuery,
    onlyAvailable,
    parsedMaxGoal,
    parsedMinGoal,
    sortBy,
    statusFilter
  ]);

  const activeFiltersCount = useMemo(() => {
    return [
      classFilter !== "all",
      statusFilter !== "all",
      normalizedQuery.length > 0,
      hasMinGoal,
      hasMaxGoal,
      onlyAvailable,
      sortBy !== "newest"
    ].filter(Boolean).length;
  }, [classFilter, hasMaxGoal, hasMinGoal, normalizedQuery.length, onlyAvailable, sortBy, statusFilter]);

  return (
    <section className="shop-layout">
      <div className="shop-side">
        <aside className="card shop-card shop-filters">
          <h2>Find Property</h2>
          <p>Search for listing ID, title, or owner.</p>

          <div className="search-toolbar">
            <label className="search-toolbar__field">
              Search
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Title, owner or listing id"
              />
            </label>
            <button
              className={`search-settings-btn ${showSearchSettings ? "is-open" : ""}`}
              type="button"
              onClick={() => setShowSearchSettings((prev) => !prev)}
              aria-label={showSearchSettings ? "Hide search settings" : "Show search settings"}
              aria-expanded={showSearchSettings}
              title="Search settings"
            >
              <svg className="search-settings-btn__icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h10" />
                <path d="M4 17h16" />
                <path d="M14 7l2-2 2 2-2 2z" />
                <path d="M8 17l2-2 2 2-2 2z" />
              </svg>
              <span className="sr-only">{showSearchSettings ? "Hide filters" : "Show filters"}</span>
            </button>
          </div>
        </aside>

        {showSearchSettings ? (
          <aside className="card shop-card search-settings-card">
            <div className="search-settings-head">
              <h3>
                Search Settings
                <span className="search-settings-badge">
                  {activeFiltersCount} active
                </span>
              </h3>
              <button
                className="btn btn--tiny btn--soft"
                type="button"
                onClick={() => setShowSearchSettings(false)}
              >
                Close
              </button>
            </div>

            <div className="shop-filters__grid">
              <CustomSelect
                label="Class"
                id="classFilter"
                value={classFilter}
                options={CLASS_OPTIONS}
                onChange={setClassFilter}
              />
              <CustomSelect
                label="Status"
                id="statusFilter"
                value={statusFilter}
                options={STATUS_OPTIONS}
                onChange={setStatusFilter}
              />
            </div>

            <div className="shop-filters__grid shop-filters__grid--range">
              <label className="range-field">
                <span className="range-label">Min Goal (ETH)</span>
                <input
                  className="range-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={minGoal}
                  onChange={(event) => setMinGoal(event.target.value)}
                  placeholder="0.10"
                />
              </label>
              <label className="range-field">
                <span className="range-label">Max Goal (ETH)</span>
                <input
                  className="range-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={maxGoal}
                  onChange={(event) => setMaxGoal(event.target.value)}
                  placeholder="5.00"
                />
              </label>
            </div>

            <CustomSelect label="Sort by" id="sortBy" value={sortBy} options={SORT_OPTIONS} onChange={setSortBy} />

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(event) => setOnlyAvailable(event.target.checked)}
              />
              Show only available for investment
            </label>

            <button
              className="btn btn--soft"
              onClick={() => {
                setQuery("");
                setClassFilter("all");
                setStatusFilter("all");
                setMinGoal("");
                setMaxGoal("");
                setOnlyAvailable(false);
                setSortBy("newest");
              }}
            >
              Reset filters
            </button>
          </aside>
        ) : null}
      </div>

      <div className="shop-results">
        <article className="card shop-card shop-summary-card">
          <div className="shop-summary-card__head">
            <div>
              <h2>Marketplace</h2>
              <p>Browse all listings and filter by class or lifecycle status.</p>
            </div>
            <span className={`status-pill ${activeFiltersCount > 0 ? "status-pill--funding" : "status-pill--pending"}`}>
              {activeFiltersCount > 0 ? `${activeFiltersCount} filter(s) active` : "No active filters"}
            </span>
          </div>
          <div className="filters-meta">
            <span>Total listings: {listings.length}</span>
            <span>Visible now: {filtered.length}</span>
            <span>Hidden: {Math.max(listings.length - filtered.length, 0)}</span>
          </div>
        </article>

        {filtered.length === 0 ? (
          <article className="card empty">No listings match your filter.</article>
        ) : (
          filtered.map((listing) => <ListingCard key={listing.id} listing={listing} />)
        )}
      </div>
    </section>
  );
}
