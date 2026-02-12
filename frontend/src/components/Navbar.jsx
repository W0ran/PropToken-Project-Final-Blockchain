import React, { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { useDapp } from "../context/DappContext";
import { formatEth, formatUnits, getChainName, shortAddress } from "../utils";
import logo from "../assets/proptoken-logo.svg";

const NAV_ITEMS = [
  { to: "/", label: "Landing" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/create", label: "List Property" },
  { to: "/my-listings", label: "My Listings" }
];

export default function Navbar() {
  const [compact, setCompact] = useState(false);
  const compactStateRef = useRef(false);

  const {
    address,
    chainId,
    connectWallet,
    ethBalance,
    rewardTokenBalance,
    rewardTokenDecimals,
    rewardTokenSymbol,
    isConnected,
    isRefreshing,
    refreshAll,
    isAdmin
  } = useDapp();

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY || 0;
      const nextCompact = y > 0;
      if (nextCompact !== compactStateRef.current) {
        compactStateRef.current = nextCompact;
        setCompact(nextCompact);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`topbar ${compact ? "topbar--compact" : ""}`}>
      <div className="topbar__row">
        <div className="topbar__left brand-wrap">
          <img src={logo} alt="PropToken logo" className="brand-logo" />
          <div className="brand-content">
            <h1 className="brand">PropToken</h1>
            <p className="subtitle">Real-estate tokenization on Sepolia</p>
          </div>
        </div>

        <div className="topbar__actions topbar__collapsible">
          <span className={`wallet-pill ${isConnected ? "wallet-pill--ok" : ""}`}>
            {isConnected ? "Connected" : "Disconnected"}
          </span>
          <NavLink
            to="/admin"
            className={`icon-admin-btn ${isAdmin ? "icon-admin-btn--active" : ""}`}
            title="Admin panel"
            aria-label="Admin panel"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l7 3v5c0 4.6-2.7 8.8-7 10-4.3-1.2-7-5.4-7-10V6l7-3zM9 12l2 2 4-4" />
            </svg>
          </NavLink>
          {isConnected ? (
            <button className="btn btn--soft" onClick={refreshAll} disabled={isRefreshing}>
              Refresh
            </button>
          ) : null}
          <button className="btn" onClick={() => connectWallet(true)}>
            {isConnected ? "Wallet Connected" : "Connect MetaMask"}
          </button>
          <NavLink
            to="/portfolio"
            className={({ isActive }) =>
              `icon-portfolio-btn ${isActive ? "icon-portfolio-btn--active" : ""}`
            }
            title="Portfolio"
            aria-label="Portfolio"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 8.5h16" />
              <path d="M4 12.5h10" />
              <path d="M4 16.5h14" />
              <circle cx="18" cy="12.5" r="3.25" />
            </svg>
          </NavLink>
        </div>
      </div>

      <div className="topbar__meta topbar__collapsible">
        <span>
          <strong>Address:</strong> {isConnected ? shortAddress(address) : "Not connected"}
        </span>
        <span>
          <strong>Network:</strong> {getChainName(chainId)}
        </span>
        <span>
          <strong>ETH:</strong> {formatEth(ethBalance, 4)}
        </span>
        <span>
          <strong>{rewardTokenSymbol}:</strong>{" "}
          {formatUnits(rewardTokenBalance, rewardTokenDecimals, 4)}
        </span>
      </div>

      <nav className="topnav">
        {NAV_ITEMS.filter((item) => item.to !== "/portfolio").map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `navlink ${isActive ? "is-active" : ""}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
