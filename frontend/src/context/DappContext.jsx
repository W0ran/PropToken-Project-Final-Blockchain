import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { ERC20_ABI, PLATFORM_ABI } from "../abi";
import { PLATFORM_ADDRESS, SUPPORTED_CHAIN_IDS, TARGET_CHAIN_ID, TARGET_CHAIN_PARAMS } from "../config";
import { getStatusLabel, parseContractError } from "../utils";

const DappContext = createContext(null);

const EMPTY_TX = {
  state: "idle",
  label: "",
  hash: "",
  error: ""
};

function normalizeListing(raw, id) {
  return {
    id,
    owner: raw.owner,
    title: raw.title,
    areaSqm: Number(raw.areaSqm),
    classLevel: Number(raw.classLevel),
    deadline: Number(raw.deadline),
    verified: raw.verified,
    finalized: raw.finalized,
    basePriceWei: raw.basePriceWei,
    totalShares: Number(raw.totalShares),
    soldShares: Number(raw.soldShares),
    shareToken: raw.shareToken,
    raisedWei: raw.raisedWei
  };
}

export function DappProvider({ children }) {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [address, setAddress] = useState("");
  const [chainId, setChainId] = useState(0);
  const [platformAddress, setPlatformAddress] = useState(
    (window.localStorage.getItem("platformAddress") || PLATFORM_ADDRESS || "").trim()
  );

  const [platformOwner, setPlatformOwner] = useState("");
  const [rewardTokenAddress, setRewardTokenAddress] = useState("");
  const [rewardRate, setRewardRate] = useState(0n);
  const [rewardTokenSymbol, setRewardTokenSymbol] = useState("REW");
  const [rewardTokenDecimals, setRewardTokenDecimals] = useState(18);
  const [rewardTokenBalance, setRewardTokenBalance] = useState(0n);
  const [ethBalance, setEthBalance] = useState(0n);
  const [priceRates, setPriceRates] = useState({ 1: 0n, 2: 0n, 3: 0n });
  const [listings, setListings] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [txStatus, setTxStatus] = useState(EMPTY_TX);
  const [globalError, setGlobalError] = useState("");

  const hasMetaMask = typeof window !== "undefined" && Boolean(window.ethereum);
  const isConnected = Boolean(address);
  const isWrongNetwork = Boolean(chainId) && !SUPPORTED_CHAIN_IDS.includes(chainId);
  const isPlatformAddressValid =
    Boolean(platformAddress) &&
    ethers.isAddress(platformAddress) &&
    platformAddress !== ethers.ZeroAddress;
  const isAdmin = Boolean(address && platformOwner && address.toLowerCase() === platformOwner.toLowerCase());

  const platformReader = useMemo(() => {
    if (!provider || !isPlatformAddressValid) {
      return null;
    }
    return new ethers.Contract(platformAddress, PLATFORM_ABI, provider);
  }, [provider, isPlatformAddressValid, platformAddress]);

  const connectWallet = useCallback(
    async (requestAccounts = true) => {
      if (!hasMetaMask) {
        setGlobalError("MetaMask is not installed.");
        return;
      }

      try {
        setGlobalError("");
        const nextProvider = new ethers.BrowserProvider(window.ethereum);
        if (requestAccounts) {
          await nextProvider.send("eth_requestAccounts", []);
        }

        const accounts = await nextProvider.send("eth_accounts", []);
        const network = await nextProvider.getNetwork();

        setProvider(nextProvider);
        setChainId(Number(network.chainId));

        if (accounts.length === 0) {
          setSigner(null);
          setAddress("");
          return;
        }

        const nextSigner = await nextProvider.getSigner();
        const nextAddress = await nextSigner.getAddress();
        setSigner(nextSigner);
        setAddress(nextAddress);
      } catch (error) {
        setGlobalError(parseContractError(error));
      }
    },
    [hasMetaMask]
  );

  const switchToTargetNetwork = useCallback(async () => {
    if (!hasMetaMask) {
      setGlobalError("MetaMask is not installed.");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: TARGET_CHAIN_PARAMS.chainId }]
      });
    } catch (error) {
      if (error?.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [TARGET_CHAIN_PARAMS]
        });
      } else {
        setGlobalError(parseContractError(error));
        return;
      }
    }

    await connectWallet(false);
  }, [connectWallet, hasMetaMask]);

  const runTx = useCallback(
    async (label, txFn) => {
      if (!signer || !isPlatformAddressValid) {
        throw new Error("Wallet is not ready for transactions.");
      }

      try {
        setGlobalError("");
        const platformWriter = new ethers.Contract(platformAddress, PLATFORM_ABI, signer);
        const tx = await txFn(platformWriter);
        setTxStatus({ state: "pending", label, hash: tx.hash, error: "" });
        await tx.wait();
        setTxStatus({ state: "success", label, hash: tx.hash, error: "" });
        return tx.hash;
      } catch (error) {
        const parsed = parseContractError(error);
        setTxStatus({ state: "error", label, hash: "", error: parsed });
        throw error;
      }
    },
    [isPlatformAddressValid, platformAddress, signer]
  );

  const loadWalletBalances = useCallback(
    async (rewardAddressOverride = "") => {
    if (!provider || !address) {
      setEthBalance(0n);
      setRewardTokenBalance(0n);
      return;
    }

    const eth = await provider.getBalance(address);
    setEthBalance(eth);

      const rewardAddress = rewardAddressOverride || rewardTokenAddress;
      if (!rewardAddress || !ethers.isAddress(rewardAddress) || rewardAddress === ethers.ZeroAddress) {
      setRewardTokenBalance(0n);
      return;
    }

      const tokenReader = new ethers.Contract(rewardAddress, ERC20_ABI, provider);
    const balance = await tokenReader.balanceOf(address);
    setRewardTokenBalance(balance);
    },
    [address, provider, rewardTokenAddress]
  );

  const loadPlatformData = useCallback(async () => {
    if (!platformReader) {
      setPlatformOwner("");
      setRewardTokenAddress("");
      setRewardRate(0n);
      setPriceRates({ 1: 0n, 2: 0n, 3: 0n });
      setListings([]);
      return "";
    }

    const [owner, rewardAddress, rewardTokensPerEth, class1, class2, class3, countRaw] =
      await Promise.all([
        platformReader.owner(),
        platformReader.rewardToken(),
        platformReader.rewardTokensPerEth(),
        platformReader.pricePerSqmWei(1),
        platformReader.pricePerSqmWei(2),
        platformReader.pricePerSqmWei(3),
        platformReader.getListingsCount()
      ]);

    setPlatformOwner(owner);
    setRewardTokenAddress(rewardAddress);
    setRewardRate(rewardTokensPerEth);
    setPriceRates({ 1: class1, 2: class2, 3: class3 });

    if (ethers.isAddress(rewardAddress) && rewardAddress !== ethers.ZeroAddress) {
      const tokenReader = new ethers.Contract(rewardAddress, ERC20_ABI, provider || signer);
      const [symbol, decimals] = await Promise.all([
        tokenReader.symbol().catch(() => "REW"),
        tokenReader.decimals().catch(() => 18)
      ]);
      setRewardTokenSymbol(symbol);
      setRewardTokenDecimals(Number(decimals));
    } else {
      setRewardTokenSymbol("REW");
      setRewardTokenDecimals(18);
    }

    const count = Number(countRaw);
    if (!Number.isFinite(count) || count <= 0) {
      setListings([]);
      return rewardAddress;
    }

    const now = Math.floor(Date.now() / 1000);
    const rows = await Promise.all(
      Array.from({ length: count }, async (_, i) => {
        const raw = await platformReader.getListing(i);
        const listing = normalizeListing(raw, i);

        let myContributionWei = 0n;
        let mySharesOwned = 0n;
        if (address) {
          [myContributionWei, mySharesOwned] = await Promise.all([
            platformReader.getMyContribution(i, address),
            platformReader.sharesOwned(i, address)
          ]);
        }

        let shareTokenBalance = 0n;
        let shareTokenSymbol = "";
        if (
          listing.shareToken &&
          listing.shareToken !== ethers.ZeroAddress &&
          ethers.isAddress(listing.shareToken) &&
          address
        ) {
          const shareReader = new ethers.Contract(listing.shareToken, ERC20_ABI, provider || signer);
          const [balance, symbol] = await Promise.all([
            shareReader.balanceOf(address),
            shareReader.symbol().catch(() => "PS")
          ]);
          shareTokenBalance = balance;
          shareTokenSymbol = symbol;
        }

        const estimatedPriceWei = await platformReader
          .estimatePriceWei(listing.areaSqm, listing.classLevel)
          .catch(() => 0n);

        const progressPercent =
          listing.basePriceWei > 0n
            ? Number((listing.raisedWei * 10000n) / listing.basePriceWei) / 100
            : 0;

        return {
          ...listing,
          myContributionWei,
          mySharesOwned,
          shareTokenBalance,
          shareTokenSymbol,
          estimatedPriceWei,
          progressPercent: Math.min(Math.max(progressPercent, 0), 100),
          status: getStatusLabel(listing, now)
        };
      })
    );

    rows.sort((a, b) => b.id - a.id);
    setListings(rows);
    return rewardAddress;
  }, [address, platformReader, provider, signer]);

  const refreshAll = useCallback(async () => {
    try {
      setIsRefreshing(true);
      setGlobalError("");
      const latestRewardToken = await loadPlatformData();
      await loadWalletBalances(latestRewardToken);
    } catch (error) {
      setGlobalError(parseContractError(error));
    } finally {
      setIsRefreshing(false);
    }
  }, [loadPlatformData, loadWalletBalances]);

  const createListing = useCallback(
    async ({ title, areaSqm, classLevel, deadline }) => {
      await runTx("Create listing", (platformWriter) =>
        platformWriter.createListing(title, areaSqm, classLevel, deadline)
      );
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  const verifyAndTokenize = useCallback(
    async ({ listingId, totalShares }) => {
      await runTx("Verify and tokenize", (platformWriter) =>
        platformWriter.verifyAndTokenize(listingId, totalShares)
      );
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  const purchaseShares = useCallback(
    async ({ listingId, ethValue }) => {
      const valueWei = ethers.parseEther(ethValue);
      await runTx(`Invest in property #${listingId}`, (platformWriter) =>
        platformWriter.purchaseShares(listingId, { value: valueWei })
      );
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  const finalizeListing = useCallback(
    async (listingId) => {
      await runTx(`Finalize property #${listingId}`, (platformWriter) => platformWriter.finalize(listingId));
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  const withdrawFunds = useCallback(
    async (listingId) => {
      await runTx(`Withdraw property #${listingId}`, (platformWriter) => platformWriter.withdraw(listingId));
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  const updateRewardRate = useCallback(
    async (tokensPerEthText) => {
      const rate = ethers.parseUnits(tokensPerEthText, 18);
      await runTx("Update reward rate", (platformWriter) => platformWriter.setRewardRate(rate));
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  const updatePriceRate = useCallback(
    async ({ classLevel, weiPerSqm }) => {
      await runTx(`Update class ${classLevel} rate`, (platformWriter) =>
        platformWriter.setPriceRate(classLevel, weiPerSqm)
      );
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  const estimatePrice = useCallback(
    async ({ areaSqm, classLevel }) => {
      if (!platformReader) {
        return 0n;
      }
      return platformReader.estimatePriceWei(areaSqm, classLevel);
    },
    [platformReader]
  );

  const setRewardToken = useCallback(
    async (rewardTokenAddr) => {
      await runTx("Set reward token", (platformWriter) => platformWriter.setRewardToken(rewardTokenAddr));
      await refreshAll();
    },
    [refreshAll, runTx]
  );

  useEffect(() => {
    if (platformAddress.trim()) {
      window.localStorage.setItem("platformAddress", platformAddress.trim());
    }
  }, [platformAddress]);

  useEffect(() => {
    connectWallet(false);
  }, [connectWallet]);

  useEffect(() => {
    if (!hasMetaMask) {
      return undefined;
    }

    const handleAccountsChanged = () => connectWallet(false);
    const handleChainChanged = () => connectWallet(false);

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [connectWallet, hasMetaMask]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (txStatus.state !== "success" && txStatus.state !== "error") {
      return undefined;
    }
    const timeout = setTimeout(() => {
      setTxStatus(EMPTY_TX);
    }, 10000);
    return () => clearTimeout(timeout);
  }, [txStatus.state]);

  const value = useMemo(
    () => ({
      hasMetaMask,
      provider,
      signer,
      address,
      chainId,
      targetChainId: TARGET_CHAIN_ID,
      platformAddress,
      setPlatformAddress,
      isPlatformAddressValid,
      isConnected,
      isWrongNetwork,
      isAdmin,
      platformOwner,
      rewardTokenAddress,
      rewardRate,
      rewardTokenSymbol,
      rewardTokenDecimals,
      rewardTokenBalance,
      ethBalance,
      priceRates,
      listings,
      isRefreshing,
      txStatus,
      globalError,
      setGlobalError,
      setTxStatus,
      connectWallet,
      switchToTargetNetwork,
      refreshAll,
      createListing,
      verifyAndTokenize,
      purchaseShares,
      finalizeListing,
      withdrawFunds,
      updateRewardRate,
      updatePriceRate,
      estimatePrice,
      setRewardToken
    }),
    [
      address,
      chainId,
      connectWallet,
      createListing,
      estimatePrice,
      ethBalance,
      finalizeListing,
      globalError,
      hasMetaMask,
      isAdmin,
      isConnected,
      isPlatformAddressValid,
      isRefreshing,
      isWrongNetwork,
      listings,
      platformAddress,
      platformOwner,
      priceRates,
      provider,
      purchaseShares,
      refreshAll,
      rewardRate,
      rewardTokenAddress,
      rewardTokenBalance,
      rewardTokenDecimals,
      rewardTokenSymbol,
      setRewardToken,
      setPlatformAddress,
      setTxStatus,
      signer,
      switchToTargetNetwork,
      TARGET_CHAIN_ID,
      txStatus,
      updatePriceRate,
      updateRewardRate,
      verifyAndTokenize,
      withdrawFunds
    ]
  );

  return <DappContext.Provider value={value}>{children}</DappContext.Provider>;
}

export function useDapp() {
  const context = useContext(DappContext);
  if (!context) {
    throw new Error("useDapp must be used inside DappProvider");
  }
  return context;
}
