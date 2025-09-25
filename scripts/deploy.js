// We require the Hardhat Runtime Environment explicitly here. This is optional
// but useful for running the script in a standalone fashion through `node <script>`.
//
// You can also run a script with `npx hardhat run <script>`. If you do that, Hardhat
// will compile your contracts, add the Hardhat Runtime Environment's members to the
// global scope, and execute the script.
const hre = require("hardhat");
const weth = "0x4200000000000000000000000000000000000006";

async function main() {
  const Trader = await hre.ethers.getContractFactory("Trader");

  const trader = await Trader.deploy(weth);

  await trader.deployed();

  console.log(`The Trader contract deployed to ${trader.address}`);
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
