// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract PropertyShareToken is ERC20 {
    address public immutable minter;
    uint256 public immutable cap;

    error NotMinter();
    error CapExceeded();
    error InvalidMinter();
    error InvalidCap();

    constructor(
        string memory name_,
        string memory symbol_,
        address minter_,
        uint256 cap_
    ) ERC20(name_, symbol_) {
        if (minter_ == address(0)) revert InvalidMinter();
        if (cap_ == 0) revert InvalidCap();
        minter = minter_;
        cap = cap_;
    }

    function decimals() public pure override returns (uint8) {
        return 0;
    }

    function mint(address to, uint256 amount) external {
        if (msg.sender != minter) revert NotMinter();
        if (totalSupply() + amount > cap) revert CapExceeded();
        _mint(to, amount);
    }
}
