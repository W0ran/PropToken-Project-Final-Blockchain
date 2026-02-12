export const PLATFORM_ABI = [
  "function owner() view returns (address)",
  "function rewardToken() view returns (address)",
  "function rewardTokensPerEth() view returns (uint256)",
  "function pricePerSqmWei(uint8) view returns (uint256)",
  "function getListingsCount() view returns (uint256)",
  "function getListing(uint256 listingId) view returns (tuple(address owner,string title,uint256 areaSqm,uint8 classLevel,uint256 deadline,bool verified,bool finalized,uint256 basePriceWei,uint256 totalShares,uint256 soldShares,address shareToken,uint256 raisedWei))",
  "function estimatePriceWei(uint256 areaSqm,uint8 classLevel) view returns (uint256)",
  "function contributionsWei(uint256 listingId,address user) view returns (uint256)",
  "function sharesOwned(uint256 listingId,address user) view returns (uint256)",
  "function getMyContribution(uint256 listingId,address user) view returns (uint256)",
  "function createListing(string title,uint256 areaSqm,uint8 classLevel,uint256 deadline) returns (uint256)",
  "function verifyAndTokenize(uint256 listingId,uint256 totalShares)",
  "function purchaseShares(uint256 listingId) payable",
  "function finalize(uint256 listingId)",
  "function withdraw(uint256 listingId)",
  "function setPriceRate(uint8 classLevel,uint256 weiPerSqm)",
  "function setRewardRate(uint256 newRate)",
  "function setRewardToken(address rewardTokenAddress)"
];

export const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address account) view returns (uint256)"
];
