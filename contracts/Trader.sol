// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Interfaces for Balancer V2
interface IVault {
    function flashLoan(
        IFlashLoanRecipient recipient,
        IERC20[] calldata tokens,
        uint256[] calldata amounts,
        bytes calldata data
    ) external;

    /**
     * @dev Emitted for each individual flash loan performed by `flashLoan`.
     */
    event FlashLoan(IFlashLoanRecipient indexed recipient, IERC20 indexed token, uint256 amount, uint256 feeAmount);

}

interface IFlashLoanRecipient {
    function receiveFlashLoan(
        IERC20[] memory tokens,
        uint256[] memory amounts,
        uint256[] memory fees,
        bytes memory data
    ) external;
}

// Interfaces for Uniswap V2 and V3
interface IUniswapV2Router02 {
    function swapExactTokensForTokens(
        uint amountIn,
        uint amountOutMin,
        address[] calldata path,
        address to,
        uint deadline
    ) external returns (uint[] memory amounts);

    function swapExactETHForTokens(
        uint amountOutMin,
        address[] calldata path,
        address to,
        uint deadline
    ) external payable returns (uint[] memory amounts);

    function quote(uint amountA, uint reserveA, uint reserveB) external pure returns (uint amountB);

    function getAmountOut(uint amountIn, uint reserveIn, uint reserveOut) external pure returns (uint amountOut);

    function getAmountIn(uint amountOut, uint reserveIn, uint reserveOut) external pure returns (uint amountIn);

    function getAmountsOut(uint amountIn, address[] memory path) external view returns (uint[] memory amounts);

    function factory() external view returns (address);
}

interface ISwapRouter02 {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint deadline;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(ExactInputSingleParams calldata params)
        external
        payable
        returns (uint256 amountOut);
}

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    function decimals() external view returns (uint8);
}

contract Trader is IFlashLoanRecipient {
    IVault private constant vault =
        IVault(0xBA12222222228d8Ba445958a75a0704d566BF2C8);

    address public wethAddress;
    address public coinAddress;
    address public owner;

    uint256 public approveValue0;
    uint256 public approveValue1;
    uint256 public useDeadline;
    uint256 public statusValue;

    IUniswapV2Router02 public v2Router;
    ISwapRouter02 public v3Router;

    constructor(address _wethAddress) {
        require(_wethAddress != address(0), "WETH address cannot be zero");
        wethAddress = _wethAddress;
        owner = msg.sender;
    }

    function executeTrade(
        address _tokenAddress,
        uint256[] memory _amounts,
        address[] memory _markets,
        uint24[] memory _feeData,
        uint256[] memory _useData
    ) external {
        coinAddress = _tokenAddress;
        useDeadline =  _useData[0];

        bytes memory data = abi.encode(_amounts, _markets, _feeData, _useData);

        // Token to flash loan, by default we are flash loaning 1 token.
        IERC20[] memory tokens = new IERC20[](1);
        tokens[0] = IERC20(wethAddress);

        // Flash loan amount.
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = _amounts[0];

        vault.flashLoan(this, tokens, amounts, data);    
    }

    function receiveFlashLoan(
        IERC20[] memory tokens,
        uint256[] memory amounts,
        uint256[] memory feeAmounts,
        bytes memory userData
    ) external override {
        require(msg.sender == address(vault));
        
        uint256 flashAmount = amounts[0];

        (uint256[] memory _amounts, address[] memory _markets, uint24[] memory _feeData, uint256[] memory _useData) = abi.decode(
            userData, 
            (uint256[], address[], uint24[], uint256[])
        );

        // Use the money here!
        address[] memory path1 = new address[](2);
        uint256 totalOut0;
        uint256 vers1 = _useData[1];
        uint256 vers2 = _useData[2];

        if(vers1 == 2) {
            path1[0] = wethAddress;
            path1[1] = coinAddress;

            totalOut0 = _swapOnV2(_markets[0], path1, flashAmount, _amounts[1]);
        } else {
            totalOut0 = _swapOnV3(
                _markets[0],
                wethAddress,
                coinAddress,
                _feeData[0],
                flashAmount,
                _amounts[1]
            );
        }

        _completeTrade(
            _markets[1], 
            vers2, 
            _feeData[1], 
            IERC20(coinAddress).balanceOf(address(this)),
            totalOut0
        );

        IERC20(wethAddress).transfer(address(vault), flashAmount);
        statusValue = 185;

        IERC20(wethAddress).transfer(owner, IERC20(wethAddress).balanceOf(address(this)));
    }

    // -- INTERNAL FUNCTIONS -- //

    function _swapOnV2(
        address _router1,
        address[] memory _path,
        uint256 _amountIn,
        uint256 _approvedAmount
    ) internal returns (uint256) {
        bool success = IERC20(_path[0]).approve(_router1, _approvedAmount);
        require(success, "Token approval failed");

        v2Router = IUniswapV2Router02(_router1);
        v2Router.swapExactTokensForTokens(
            _amountIn,
            0,
            _path,
            address(this),
            useDeadline
        );

        approveValue0 = IERC20(_path[1]).balanceOf(address(this)) * 2;
        
        return approveValue0;
    }

    function _swapOnV3(
        address router2,
        address tokenIn,
        address tokenOut,
        uint24 fee,
        uint256 amountIn,
        uint256 authAmount
    ) internal returns (uint256) {
        bool routerApproved = IERC20(tokenIn).approve(router2, authAmount);
        require(routerApproved, "Token approval failed");

        v3Router = ISwapRouter02( router2 );

        ISwapRouter02.ExactInputSingleParams memory params = ISwapRouter02
            .ExactInputSingleParams({
            tokenIn: tokenIn,
            tokenOut: tokenOut,
            fee: fee,
            recipient: address(this),
            deadline: useDeadline,
            amountIn: amountIn,
            amountOutMinimum: 0,
            sqrtPriceLimitX96: 0
        });

        
        uint256 exitTokens = v3Router.exactInputSingle(params);
        approveValue1 = IERC20(tokenOut).balanceOf(address(this)) * 2;

        return exitTokens;
    }

    function _completeTrade(
        address _tokenSeller,
        uint256 _stock, 
        uint24 _fee, 
        uint256 _amounts3,
        uint256 _approval3
        ) internal {
        address[] memory path2 = new address[](2);
        uint256 finalAmount;

        if (_stock == 2) {
            path2[0] = coinAddress;
            path2[1] = wethAddress;

            finalAmount = _swapOnV2(_tokenSeller, path2, _amounts3, _approval3);
        } else {
            finalAmount = _swapOnV3(
                _tokenSeller,
                coinAddress,
                wethAddress,
                _fee,
                _amounts3,
                _approval3
            );
        }
    }

    function _getBalance(address _tokenAddress) external view returns (uint256) {
        return IERC20(_tokenAddress).balanceOf(address(this));
    }

    function _withdrawTokens(address _tokenAddress) external onlyOwner {
        IERC20 token = IERC20(_tokenAddress);
        token.transfer(msg.sender, token.balanceOf(address(this)));
    }

    function _getStatus() external view returns (uint256) {
        return statusValue;
    }

    modifier onlyOwner() {
        require(
            msg.sender == owner,
            "Only the contract owner can call this function"
        );
        _;
    }

    receive() external payable {}
}