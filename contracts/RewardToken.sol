// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract RewardToken is ERC20 {
    address public immutable minter;

    error NotMinter();
    error InvalidMinter();

    constructor(address minter_) ERC20("RewardToken", "REW") {
        if (minter_ == address(0)) revert InvalidMinter();
        minter = minter_;
    }

    function mint(address to, uint256 amount) external {
        if (msg.sender != minter) revert NotMinter();
        _mint(to, amount);
    }
}
