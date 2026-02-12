import { ethers } from "ethers";
import { CHAIN_LABELS, EXPLORERS } from "./config";

export function shortAddress(value) {
  if (!value) {
    return "-";
  }
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

export function formatEth(value, digits = 4) {
  try {
    return formatNumber(ethers.formatEther(value), digits);
  } catch {
    return "0";
  }
}

export function formatUnits(value, decimals = 18, digits = 4) {
  try {
    return formatNumber(ethers.formatUnits(value, decimals), digits);
  } catch {
    return "0";
  }
}

export function formatNumber(value, digits = 4) {
  const [integerPart, decimalPart = ""] = String(value).split(".");
  const withSeparator = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (digits <= 0 || decimalPart.length === 0) {
    return withSeparator;
  }

  const clipped = decimalPart.slice(0, digits).replace(/0+$/, "");
  return clipped.length > 0 ? `${withSeparator}.${clipped}` : withSeparator;
}

export function formatDateTime(unixSeconds) {
  const value = Number(unixSeconds);
  if (!Number.isFinite(value) || value <= 0) {
    return "-";
  }
  return new Date(value * 1000).toLocaleString();
}

export function parseContractError(error) {
  return (
    error?.shortMessage ||
    error?.reason ||
    error?.error?.message ||
    error?.message ||
    "Unknown transaction error"
  );
}

export function getStatusLabel(listing, nowTsSec = Math.floor(Date.now() / 1000)) {
  if (!listing.verified) {
    return "Pending";
  }
  if (listing.finalized) {
    return "Finalized";
  }
  if (listing.deadline <= nowTsSec) {
    return "Verified";
  }
  if (listing.totalShares > 0 && listing.soldShares >= listing.totalShares) {
    return "Verified";
  }
  return "Funding";
}

export function toUnixSecondsFromLocalDatetime(value) {
  const millis = Date.parse(value);
  if (Number.isNaN(millis)) {
    return 0;
  }
  return Math.floor(millis / 1000);
}

export function unixToDatetimeLocal(unixSeconds) {
  const date = new Date(unixSeconds * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function getChainName(chainId) {
  if (!chainId) {
    return "Not connected";
  }
  return CHAIN_LABELS[chainId] || `Chain ${chainId}`;
}

export function getExplorerTxLink(chainId, hash) {
  const base = EXPLORERS[chainId];
  if (!base || !hash) {
    return "";
  }
  return `${base}/tx/${hash}`;
}

export function getExplorerAddressLink(chainId, address) {
  const base = EXPLORERS[chainId];
  if (!base || !address) {
    return "";
  }
  return `${base}/address/${address}`;
}
