require("dotenv").config();
const { ethers } = require("ethers");
const { expect } = require("chai");

const config = require("../config.json");
const { log } = require("winston");
const IRoaster = require("../artifacts/contracts/Roaster.sol/Roaster.json");

// -- ADDRESSES -- //
const talker = process.env.ARB_CONTRACT;
const weth = "0x4200000000000000000000000000000000000006";
const token = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; //USDC
const router1 = "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24";
const router2 = "0xFB7eF66a7e61224DD6FcD0D7d9C3be5C8B049b9f";

const ETH = "0x4200000000000000000000000000000000000006";
const fee1 = 5000; //WETH/USDC POOL FEES
const fee2 = 1000;
const flat = 0;

const AMOUNT = "0.00035";
const readyAmount = Number(ethers.utils.parseUnits(AMOUNT, "ether"));

const startonV2 = false;
const version = 3;

const list = [router1, router2];
const extraData = [version, flat, fee1];

describe("Roaster", () => {
  let owner;
  let roaster;

  beforeEach(async () => {
    [owner] = await hre.ethers.getSigners();

    roaster = await hre.ethers.deployContract("Roaster", [
      config.ADDRESSES.WETH
    ]);

    await roaster.deployed();
  });

  describe("Deployment", () => {
    it("Sets the owner", async () => {
      expect(await roaster.owner()).to.equal(await owner.getAddress());
    });

    it("Sets the weth address", async () => {
      expect(await roaster.wethAddress()).to.equal(config.ADDRESSES.WETH);
    });
  });

  describe("Perform a Trade", () => {
    it("Should set the buying router address", async () => {
      const tx1 = await roaster.performSwap(
        startonV2,
        token,
        readyAmount,
        list,
        extraData
      );
      expect(await roaster.buyAddress()).to.equal(router1);
    });

    it("Should set the selling router address", async () => {
      const tx2 = await roaster.performSwap(
        startonV2,
        token,
        readyAmount,
        list,
        extraData
      );
      expect(await roaster.sellAddress()).to.equal(router2);
    });

    it("Should set the second token address", async () => {
      const tx3 = await roaster.performSwap(
        startonV2,
        token,
        readyAmount,
        list,
        extraData
      );
      expect(await roaster.coinAddress()).to.equal(token);
    });

    it("Should set the value of totalX varriable", async () => {
      const tx4 = await roaster.performSwap(
        startonV2,
        token,
        readyAmount,
        list,
        extraData
      );
      expect(await roaster.totalX()).to.equal(300);
    });
  });

  describe("Helper and Support functions are accurate", async () => {
    it("Should set the value of totalX varriable", async () => {
      const tx4 = await roaster.performSwap(
        startonV2,
        token,
        readyAmount,
        list,
        extraData
      );
      expect(await roaster.profits()).to.equal(7575);
    });
  });
});
