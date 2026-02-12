export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_CHAIN_HEX = "0xaa36a7";

export const CHAIN_LABELS = {
  11155111: "Sepolia",
  31337: "Hardhat Local",
  1337: "Localhost"
};

export const EXPLORERS = {
  11155111: "https://sepolia.etherscan.io",
  1: "https://etherscan.io"
};

export const SEPOLIA_PARAMS = {
  chainId: SEPOLIA_CHAIN_HEX,
  chainName: "Sepolia Test Network",
  nativeCurrency: {
    name: "Sepolia ETH",
    symbol: "ETH",
    decimals: 18
  },
  rpcUrls: ["https://rpc.sepolia.org"],
  blockExplorerUrls: [EXPLORERS[SEPOLIA_CHAIN_ID]]
};

export const PLATFORM_ADDRESS = (import.meta.env.VITE_PLATFORM_ADDRESS || "").trim();
