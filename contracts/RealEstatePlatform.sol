// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "./PropertyShareToken.sol";
import "./RewardToken.sol";

contract RealEstatePlatform is Ownable, ReentrancyGuard {
    using Strings for uint256;

    struct Listing {
        address owner;
        string title;
        uint256 areaSqm;
        uint8 classLevel;
        uint256 deadline;
        bool verified;
        bool finalized;
        uint256 basePriceWei;
        uint256 totalShares;
        uint256 soldShares;
        address shareToken;
        uint256 raisedWei;
    }

    RewardToken public rewardToken;
    uint256 public rewardTokensPerEth;
    uint256 private listingsCount;

    mapping(uint8 => uint256) public pricePerSqmWei;
    mapping(uint256 => Listing) private listings;
    mapping(uint256 => mapping(address => uint256)) public contributionsWei;
    mapping(uint256 => mapping(address => uint256)) public sharesOwned;

    event RewardTokenSet(address indexed rewardToken);
    event RewardRateUpdated(uint256 newRate);
    event PriceRateUpdated(uint8 indexed classLevel, uint256 weiPerSqm);
    event ListingCreated(
        uint256 indexed listingId,
        address indexed owner,
        string title,
        uint256 areaSqm,
        uint8 classLevel,
        uint256 deadline
    );
    event ListingVerified(
        uint256 indexed listingId,
        address indexed shareToken,
        uint256 basePriceWei,
        uint256 totalShares
    );
    event SharesPurchased(
        uint256 indexed listingId,
        address indexed buyer,
        uint256 shares,
        uint256 exactCostWei,
        uint256 rewardAmount
    );
    event ListingFinalized(uint256 indexed listingId, uint256 soldShares, uint256 raisedWei);
    event FundsWithdrawn(uint256 indexed listingId, address indexed owner, uint256 amountWei);

    error ListingNotFound();
    error InvalidClassLevel();
    error EmptyTitle();
    error InvalidDeadline();
    error InvalidArea();
    error InvalidShares();
    error InvalidRewardToken();
    error InvalidRate();
    error AlreadyVerified();
    error AlreadyFinalized();
    error NotVerified();
    error DeadlineReached();
    error SaleNotClosed();
    error SaleClosed();
    error InsufficientPayment();
    error NoSharesRemaining();
    error ZeroSharesPurchase();
    error NotListingOwner();
    error NoFundsToWithdraw();
    error TransferFailed();

    constructor(uint256 initialRewardTokensPerEth) Ownable(msg.sender) {
        rewardTokensPerEth = initialRewardTokensPerEth;
    }

    function setRewardToken(address rewardTokenAddress) external onlyOwner {
        if (rewardTokenAddress == address(0)) revert InvalidRewardToken();
        rewardToken = RewardToken(rewardTokenAddress);
        emit RewardTokenSet(rewardTokenAddress);
    }

    function setRewardRate(uint256 newRate) external onlyOwner {
        rewardTokensPerEth = newRate;
        emit RewardRateUpdated(newRate);
    }

    function setPriceRate(uint8 classLevel, uint256 weiPerSqm) external onlyOwner {
        if (classLevel < 1 || classLevel > 3) revert InvalidClassLevel();
        if (weiPerSqm == 0) revert InvalidRate();
        pricePerSqmWei[classLevel] = weiPerSqm;
        emit PriceRateUpdated(classLevel, weiPerSqm);
    }

    function estimatePriceWei(uint256 areaSqm, uint8 classLevel) public view returns (uint256) {
        if (classLevel < 1 || classLevel > 3) revert InvalidClassLevel();
        return areaSqm * pricePerSqmWei[classLevel];
    }

    function createListing(
        string calldata title,
        uint256 areaSqm,
        uint8 classLevel,
        uint256 deadline
    ) external returns (uint256 listingId) {
        if (bytes(title).length == 0) revert EmptyTitle();
        if (areaSqm == 0) revert InvalidArea();
        if (classLevel < 1 || classLevel > 3) revert InvalidClassLevel();
        if (deadline <= block.timestamp) revert InvalidDeadline();

        listingId = listingsCount;
        listingsCount += 1;

        listings[listingId] = Listing({
            owner: msg.sender,
            title: title,
            areaSqm: areaSqm,
            classLevel: classLevel,
            deadline: deadline,
            verified: false,
            finalized: false,
            basePriceWei: 0,
            totalShares: 0,
            soldShares: 0,
            shareToken: address(0),
            raisedWei: 0
        });

        emit ListingCreated(listingId, msg.sender, title, areaSqm, classLevel, deadline);
    }

    function verifyAndTokenize(uint256 listingId, uint256 totalShares) external onlyOwner {
        Listing storage listing = _getListingStorage(listingId);

        if (listing.verified) revert AlreadyVerified();
        if (listing.finalized) revert AlreadyFinalized();
        if (block.timestamp >= listing.deadline) revert DeadlineReached();
        if (totalShares == 0) revert InvalidShares();

        uint256 basePriceWei = estimatePriceWei(listing.areaSqm, listing.classLevel);
        if (basePriceWei == 0) revert InvalidRate();

        string memory tokenName = string.concat("PropertyShares #", listingId.toString());
        string memory tokenSymbol = string.concat("PS", listingId.toString());
        PropertyShareToken shareToken = new PropertyShareToken(
            tokenName,
            tokenSymbol,
            address(this),
            totalShares
        );

        listing.verified = true;
        listing.basePriceWei = basePriceWei;
        listing.totalShares = totalShares;
        listing.shareToken = address(shareToken);

        emit ListingVerified(listingId, address(shareToken), basePriceWei, totalShares);
    }

    function purchaseShares(uint256 listingId) external payable nonReentrant {
        Listing storage listing = _getListingStorage(listingId);

        if (!listing.verified) revert NotVerified();
        if (listing.finalized) revert AlreadyFinalized();
        if (block.timestamp >= listing.deadline) revert SaleClosed();
        if (msg.value == 0) revert InsufficientPayment();
        if (address(rewardToken) == address(0)) revert InvalidRewardToken();

        uint256 remainingShares = listing.totalShares - listing.soldShares;
        if (remainingShares == 0) revert NoSharesRemaining();

        uint256 shares = (msg.value * listing.totalShares) / listing.basePriceWei;
        if (shares == 0) revert ZeroSharesPurchase();
        if (shares > remainingShares) {
            shares = remainingShares;
        }

        uint256 exactCostWei = (shares * listing.basePriceWei) / listing.totalShares;
        if (exactCostWei == 0) revert InsufficientPayment();
        uint256 refundWei = msg.value - exactCostWei;

        listing.soldShares += shares;
        listing.raisedWei += exactCostWei;

        contributionsWei[listingId][msg.sender] += exactCostWei;
        sharesOwned[listingId][msg.sender] += shares;

        PropertyShareToken(listing.shareToken).mint(msg.sender, shares);

        uint256 rewardAmount = (exactCostWei * rewardTokensPerEth) / 1e18;
        if (rewardAmount > 0) {
            rewardToken.mint(msg.sender, rewardAmount);
        }

        if (refundWei > 0) {
            (bool sent, ) = payable(msg.sender).call{value: refundWei}("");
            if (!sent) revert TransferFailed();
        }

        emit SharesPurchased(listingId, msg.sender, shares, exactCostWei, rewardAmount);

        if (listing.soldShares == listing.totalShares) {
            _finalize(listingId, listing);
        }
    }

    function finalize(uint256 listingId) external {
        Listing storage listing = _getListingStorage(listingId);
        if (!listing.verified) revert NotVerified();
        if (listing.finalized) revert AlreadyFinalized();
        if (block.timestamp < listing.deadline && listing.soldShares < listing.totalShares) {
            revert SaleNotClosed();
        }

        _finalize(listingId, listing);
    }

    function withdraw(uint256 listingId) external nonReentrant {
        Listing storage listing = _getListingStorage(listingId);
        if (msg.sender != listing.owner) revert NotListingOwner();
        if (!listing.finalized) revert SaleNotClosed();

        uint256 amount = listing.raisedWei;
        if (amount == 0) revert NoFundsToWithdraw();

        listing.raisedWei = 0;

        (bool sent, ) = payable(listing.owner).call{value: amount}("");
        if (!sent) revert TransferFailed();

        emit FundsWithdrawn(listingId, listing.owner, amount);
    }

    function getListing(uint256 listingId) external view returns (Listing memory) {
        return _getListingStorage(listingId);
    }

    function getListingsCount() external view returns (uint256) {
        return listingsCount;
    }

    function getMyContribution(uint256 listingId, address user) external view returns (uint256) {
        return contributionsWei[listingId][user];
    }

    function _finalize(uint256 listingId, Listing storage listing) internal {
        listing.finalized = true;
        emit ListingFinalized(listingId, listing.soldShares, listing.raisedWei);
    }

    function _getListingStorage(uint256 listingId) internal view returns (Listing storage listing) {
        listing = listings[listingId];
        if (listing.owner == address(0)) revert ListingNotFound();
    }
}
