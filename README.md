# Real Estate Fractional Investment DApp

A complete student-friendly full-stack DApp where properties are listed, verified by the platform, tokenized into capped ERC-20 share tokens, and funded with test ETH.

## Tech Stack
- Solidity `^0.8.20` + OpenZeppelin
- Hardhat deployment scripts
- React + Vite frontend
- `ethers` v6 + MetaMask

## Project Structure
```text
contracts/
  PropertyShareToken.sol
  RewardToken.sol
  RealEstatePlatform.sol
scripts/
  deploy.js
  demo_flow.js
frontend/
  src/
    components/
    context/
    pages/
    abi.js
    config.js
    utils.js
```

## Smart Contract Overview

### 1) `PropertyShareToken.sol`
- Dedicated ERC-20 per listing
- `decimals()` overridden to `0` (whole shares only)
- Immutable `minter` (platform contract)
- Immutable `cap` (max total shares)
- `mint(to, amount)` only for platform and cannot exceed cap

### 2) `RewardToken.sol`
- Global ERC-20: name `RewardToken`, symbol `REW`
- Immutable minter (platform contract)
- Standard 18 decimals
- `mint(to, amount)` only platform

### 3) `RealEstatePlatform.sol`
- `Ownable` + `ReentrancyGuard`
- On-chain pricing model:
  - `pricePerSqmWei[classLevel]` for class 1..3
  - `estimatePriceWei(areaSqm, classLevel) = areaSqm * pricePerSqmWei[classLevel]`
- Listing lifecycle:
  - `createListing(...)`
  - `verifyAndTokenize(listingId, totalShares)` (admin-only)
  - `purchaseShares(listingId)` payable
  - `finalize(listingId)` by anyone when sold out or deadline reached
  - `withdraw(listingId)` by property owner after finalization
- Accurate tracking:
  - `contributionsWei[listingId][user]`
  - `sharesOwned[listingId][user]`
- Reward emission:
  - `rewardAmount = exactCostWei * rewardTokensPerEth / 1e18`
  - configurable via `setRewardRate(...)`

## Pricing + Reward Logic

### Fundraising goal
When admin verifies a listing:
```text
basePriceWei = areaSqm * pricePerSqmWei[classLevel]
```

### Shares minted on purchase
```text
shares = (msg.value * totalShares) / basePriceWei
exactCostWei = (shares * basePriceWei) / totalShares
```
- Shares are clamped to remaining shares
- Excess ETH is refunded
- Contribution tracking uses `exactCostWei` (not raw `msg.value`)

### Reward token issuance
```text
rewardAmount = (exactCostWei * rewardTokensPerEth) / 1e18
```

## Setup

### 1) Install dependencies (root + frontend)
```bash
npm install
cd frontend
npm install
cd ..
```

### 2) Environment variables
Copy `.env.example` to `.env`:
```bash
PRIVATE_KEY=your_test_wallet_private_key
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY

REWARD_TOKENS_PER_ETH=100
PRICE_RATE_CLASS_1_WEI=1000000000000000
PRICE_RATE_CLASS_2_WEI=1500000000000000
PRICE_RATE_CLASS_3_WEI=2500000000000000
```

### 3) Compile contracts
```bash
npm run compile
```

## Deploy (Sepolia)
```bash
npm run deploy:sepolia
```

The script deploys:
1. `RealEstatePlatform`
2. `RewardToken` with platform as minter
3. sets reward token on platform
4. sets class price rates and reward rate

It prints contract addresses in terminal output.

## Run Frontend

### 1) Set frontend env
Create `frontend/.env`:
```bash
VITE_PLATFORM_ADDRESS=0xYourRealEstatePlatformAddress
VITE_TARGET_CHAIN_ID=11155111
```

`VITE_TARGET_CHAIN_ID` can be:
- `11155111` for Sepolia (default)
- `31337` for local Hardhat node

### 2) Start Vite app
```bash
cd frontend
npm run dev
```

Open the shown localhost URL.

## Frontend Features
- MetaMask connect + account display
- Supported network guard (Sepolia + local Hardhat) + one-click switch to target chain
- ETH + REW balances
- Listing creation with live on-chain price preview
- Marketplace with class/status filters
- Property details page with invest/finalize/admin verify/owner withdraw
- Portfolio page (contributions + share balances + REW)
- My Listings page
- Admin page for verification and pricing/reward updates
- Transaction status popup with explorer links

## Local Demo Flow (optional)
Run local node in one terminal:
```bash
npx hardhat node
```

Then in another terminal:
```bash
npx hardhat run scripts/demo_flow.js --network localhost
```

For local frontend + MetaMask:
1. Set `frontend/.env`:
```bash
VITE_PLATFORM_ADDRESS=0x... # local deployed RealEstatePlatform
VITE_TARGET_CHAIN_ID=31337
```
2. Add MetaMask network:
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
3. Import one of Hardhat test accounts from the node output into MetaMask.
