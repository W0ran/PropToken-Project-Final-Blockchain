const hre = require("hardhat");

const DEFAULT_PRICE_CLASS_1_WEI = "1000000000000000"; // 0.001 ETH
const DEFAULT_PRICE_CLASS_2_WEI = "1500000000000000"; // 0.0015 ETH
const DEFAULT_PRICE_CLASS_3_WEI = "2500000000000000"; // 0.0025 ETH
const DEFAULT_REWARD_PER_ETH = "100"; // 100 REW for 1 ETH

function envOrDefault(name, fallback) {
  return process.env[name] && process.env[name].trim() !== ""
    ? process.env[name].trim()
    : fallback;
}

async function main() {
  const [deployer] = await hre.ethers.getSigners();

  const rewardPerEth = hre.ethers.parseUnits(
    envOrDefault("REWARD_TOKENS_PER_ETH", DEFAULT_REWARD_PER_ETH),
    18
  );

  const class1Rate = BigInt(envOrDefault("PRICE_RATE_CLASS_1_WEI", DEFAULT_PRICE_CLASS_1_WEI));
  const class2Rate = BigInt(envOrDefault("PRICE_RATE_CLASS_2_WEI", DEFAULT_PRICE_CLASS_2_WEI));
  const class3Rate = BigInt(envOrDefault("PRICE_RATE_CLASS_3_WEI", DEFAULT_PRICE_CLASS_3_WEI));

  console.log("Deploying contracts with:", deployer.address);
  console.log("Network:", hre.network.name);

  const Platform = await hre.ethers.getContractFactory("RealEstatePlatform");
  const platform = await Platform.deploy(rewardPerEth);
  await platform.waitForDeployment();
  const platformAddress = await platform.getAddress();

  const RewardToken = await hre.ethers.getContractFactory("RewardToken");
  const rewardToken = await RewardToken.deploy(platformAddress);
  await rewardToken.waitForDeployment();
  const rewardTokenAddress = await rewardToken.getAddress();

  await (await platform.setRewardToken(rewardTokenAddress)).wait();
  await (await platform.setPriceRate(1, class1Rate)).wait();
  await (await platform.setPriceRate(2, class2Rate)).wait();
  await (await platform.setPriceRate(3, class3Rate)).wait();
  await (await platform.setRewardRate(rewardPerEth)).wait();

  console.log("RealEstatePlatform:", platformAddress);
  console.log("RewardToken:", rewardTokenAddress);
  console.log("rewardTokensPerEth:", (await platform.rewardTokensPerEth()).toString());
  console.log("pricePerSqmWei[class1]:", (await platform.pricePerSqmWei(1)).toString());
  console.log("pricePerSqmWei[class2]:", (await platform.pricePerSqmWei(2)).toString());
  console.log("pricePerSqmWei[class3]:", (await platform.pricePerSqmWei(3)).toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
