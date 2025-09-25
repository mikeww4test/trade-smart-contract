require("dotenv").config();
const { ethers } = require("ethers");
const Big = require("big.js");
const ITrader = require("../artifacts/contracts/Trader.sol/Trader.json");
const { log } = require("winston");
const { getAddress } = require("ethers/lib/utils");

// -- ADDRESSES -- //
const talker = process.env.ARB_CONTRACT;
const weth = "0x4200000000000000000000000000000000000006";
const token = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; //USDC
const router1 = "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24";
const router2 = "0xFB7eF66a7e61224DD6FcD0D7d9C3be5C8B049b9f";

const ETH = "0x4200000000000000000000000000000000000006";
const fee1 = 500; //WETH/USDC POOL FEES
const fee2 = 1000;
const flat = 0;

const AMOUNT = "0.5";
const avAmount = (Number(AMOUNT) * 3).toString();
const readyAmount = ethers.utils.parseUnits(AMOUNT, "ether");
const toApprove = ethers.utils.parseUnits(avAmount, "ether");
const convertedBigNumber = ethers.BigNumber.from(readyAmount);

const startonV2 = true;
const version0 = 2;
const version1 = 3;
const deadline = Math.floor(Date.now() / 1000) + 60 * 5;

const alc_key = process.env.ALCHEMY_API_KEY;

const provider = new ethers.providers.JsonRpcProvider(`
  http://127.0.0.1:8545/
  `);
//https://base-mainnet.g.alchemy.com/v2/${alc_key}

// Create Signer
const account = new ethers.Wallet(
  process.env.PRIVATE_KEY_OR_SEEDPHRASE,
  provider
);

async function main() {
  const swap = new ethers.Contract(talker, ITrader.abi, provider);
  const list = [router1, router2];
  const tradeAmounts = [readyAmount, toApprove];
  const exits = [weth, token];
  const extraData = [flat, fee1];
  const moreInfo = [deadline, version0, version1];

  //const tx2 = await swap.connect(account)._getBalance(weth);
  //const nValue = tx2;
  //const amountCoins = Number(ethers.utils.formatUnits(tx1, "ether"));

  const tx1 = await swap
    .connect(account)
    .executeTrade(token, tradeAmounts, list, extraData, moreInfo, {
      gasLimit: ethers.utils.hexlify(1560000),
    });

  await tx1.wait();

  const tx3 = await swap.connect(account)._getStatus();

  const tx4 = await swap.connect(account)._getBalance(weth);

  //console.log(`Swap Complete! ${tx1[1]}`);

  //console.log(Number(tx2));
  console.log(Number(tx3));
  console.log(Number(tx4));

  //console.log(convertedBigNumber);

  // console.log(`Your total token balance is ${amountCoins}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
