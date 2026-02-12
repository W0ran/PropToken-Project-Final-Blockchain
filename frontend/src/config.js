export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_CHAIN_HEX = "0xaa36a7";
export const LOCALHOST_CHAIN_ID = 31337;
export const LOCALHOST_CHAIN_HEX = "0x7a69";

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

export const LOCALHOST_PARAMS = {
  chainId: LOCALHOST_CHAIN_HEX,
  chainName: "Hardhat Localhost",
  nativeCurrency: {
    name: "ETH",
    symbol: "ETH",
    decimals: 18
  },
  rpcUrls: ["http://127.0.0.1:8545"],
  blockExplorerUrls: []
};

export const SUPPORTED_CHAINS = {
  [SEPOLIA_CHAIN_ID]: SEPOLIA_PARAMS,
  [LOCALHOST_CHAIN_ID]: LOCALHOST_PARAMS
};

export const SUPPORTED_CHAIN_IDS = Object.keys(SUPPORTED_CHAINS).map(Number);

const envTargetChainId = Number.parseInt(import.meta.env.VITE_TARGET_CHAIN_ID || "", 10);
export const TARGET_CHAIN_ID =
  Number.isFinite(envTargetChainId) && SUPPORTED_CHAIN_IDS.includes(envTargetChainId)
    ? envTargetChainId
    : SEPOLIA_CHAIN_ID;
export const TARGET_CHAIN_PARAMS = SUPPORTED_CHAINS[TARGET_CHAIN_ID];

export const PLATFORM_ADDRESS = (import.meta.env.VITE_PLATFORM_ADDRESS || "").trim();
