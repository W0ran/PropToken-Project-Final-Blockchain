const hre = require("hardhat");

async function main() {
  const [admin, seller, buyer] = await hre.ethers.getSigners();

  const rewardRate = hre.ethers.parseUnits("100", 18);

  const Platform = await hre.ethers.getContractFactory("RealEstatePlatform", admin);
  const platform = await Platform.deploy(rewardRate);
  await platform.waitForDeployment();

  const RewardToken = await hre.ethers.getContractFactory("RewardToken", admin);
  const rewardToken = await RewardToken.deploy(await platform.getAddress());
  await rewardToken.waitForDeployment();

  await (await platform.setRewardToken(await rewardToken.getAddress())).wait();
  await (await platform.setPriceRate(1, hre.ethers.parseEther("0.001"))).wait();
  await (await platform.setPriceRate(2, hre.ethers.parseEther("0.0015"))).wait();
  await (await platform.setPriceRate(3, hre.ethers.parseEther("0.0025"))).wait();

  const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
  await (await platform.connect(seller).createListing("Demo apartment", 80, 2, deadline)).wait();
  await (await platform.verifyAndTokenize(0, 1000)).wait();
  await (await platform.connect(buyer).purchaseShares(0, { value: hre.ethers.parseEther("0.04") })).wait();

  const listing = await platform.getListing(0);
  console.log("Platform:", await platform.getAddress());
  console.log("RewardToken:", await rewardToken.getAddress());
  console.log("ShareToken:", listing.shareToken);
  console.log("Raised (wei):", listing.raisedWei.toString());
  console.log("SoldShares:", listing.soldShares.toString());
  console.log("Buyer contribution:", (await platform.getMyContribution(0, buyer.address)).toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
