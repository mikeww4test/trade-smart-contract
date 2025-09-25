const ethers = require("ethers");
const routerArtifact = require("@uniswap/v2-periphery/build/UniswapV2Router02.json");
const erc20Abi = require("./erc20.json");
const wethArtifact = require("./weth.json");
require("dotenv").config();

WETH_ADDRESS = "0x4200000000000000000000000000000000000006";
USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
ROUTER_ADDRESS = "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24";
FACTORY_ADDRESS = "0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6";

// Uniswap V2 Factory ABI
const FACTORY_ABI = [
  "function getPair(address tokenA, address tokenB) external view returns (address pair)",
];

const talkerAddress = process.env.ARB_CONTRACT;

const provider = new ethers.providers.JsonRpcProvider(`
  http://127.0.0.1:8545/
  `);

const signer = new ethers.Wallet(
  process.env.PRIVATE_KEY_OR_SEEDPHRASE,
  provider
);

const factoryContract = new ethers.Contract(
  FACTORY_ADDRESS,
  FACTORY_ABI,
  provider
);

const router = new ethers.Contract(
  ROUTER_ADDRESS,
  routerArtifact.abi,
  provider
);
const usdc = new ethers.Contract(USDC_ADDRESS, erc20Abi, provider);
const weth = new ethers.Contract(WETH_ADDRESS, wethArtifact.abi, provider);
const tradeValue = ethers.utils.parseUnits("5", "ether");

const logBalances = async () => {
  const ethBalance = await provider.getBalance(signer.address);
  const usdcBalance = await usdc.balanceOf(signer.address);
  const wethBalance = await weth.balanceOf(signer.address);
  console.log("--------------------");
  console.log("ETH Balance:", ethers.utils.formatUnits(ethBalance, 18));
  console.log("WETH Balance:", ethers.utils.formatUnits(wethBalance, 18));
  console.log("USDC Balance:", ethers.utils.formatUnits(usdcBalance, 6));
  console.log("--------------------");
};

const main = async () => {
  await signer.sendTransaction({
    to: WETH_ADDRESS,
    value: tradeValue,
  });
  logBalances();

  const amountIn = ethers.utils.parseUnits("2", 18);
  const approvalAmount = (amountIn * 5).toString();

  const tx1 = await weth
    .connect(signer)
    .approve(ROUTER_ADDRESS, approvalAmount);
  tx1.wait();

  const tx2 = await weth.connect(signer).transfer(talkerAddress, amountIn);
  await tx2.wait();

  const tx3 = await router
    .connect(signer)
    .swapExactTokensForTokens(
      amountIn,
      0,
      [WETH_ADDRESS, USDC_ADDRESS],
      signer.address,
      Math.floor(Date.now() / 1000) + 60 * 5,
      {
        gasLimit: 1000000,
      }
    );
  await tx3.wait();

  logBalances();
};

main();
