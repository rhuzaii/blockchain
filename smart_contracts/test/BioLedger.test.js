const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("BioLedger", function () {
  let bioLedger;
  let owner;
  let addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const BioLedger = await ethers.getContractFactory("BioLedger");
    bioLedger = await BioLedger.deploy();
    await bioLedger.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should deploy with readingCount = 0", async function () {
      expect(await bioLedger.readingCount()).to.equal(0);
    });

    it("Should return 0 for getReadingCount initially", async function () {
      expect(await bioLedger.getReadingCount()).to.equal(0);
    });
  });

  describe("storeData", function () {
    const sensorId = "S001";
    const ipfsCid = "QmTestCidAbcdefghijklmnopqrstuvwxyz12345678901234";
    const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test-data"));

    it("Should store a normal reading and return ID 0", async function () {
      const tx = await bioLedger.storeData(
        sensorId,
        ipfsCid,
        dataHash,
        false,
        true
      );
      const receipt = await tx.wait();
      expect(await bioLedger.readingCount()).to.equal(1);
    });

    it("Should increment readingCount with each store", async function () {
      await bioLedger.storeData(sensorId, ipfsCid, dataHash, false, true);
      await bioLedger.storeData("S002", ipfsCid, dataHash, false, true);
      expect(await bioLedger.readingCount()).to.equal(2);
    });

    it("Should emit DataStored event", async function () {
      await expect(
        bioLedger.storeData(sensorId, ipfsCid, dataHash, false, true)
      )
        .to.emit(bioLedger, "DataStored")
        .withArgs(0, sensorId, ipfsCid, false);
    });

    it("Should emit AlertTriggered when isAnomaly=true", async function () {
      await expect(
        bioLedger.storeData(sensorId, ipfsCid, dataHash, true, true)
      )
        .to.emit(bioLedger, "AlertTriggered")
        .withArgs(0, sensorId, "Anomaly detected in sensor reading");
    });

    it("Should emit AlertTriggered when isTrusted=false", async function () {
      await expect(
        bioLedger.storeData(sensorId, ipfsCid, dataHash, false, false)
      )
        .to.emit(bioLedger, "AlertTriggered")
        .withArgs(0, sensorId, "Sensor reading failed trust verification");
    });

    it("Should emit AlertTriggered with combined reason when both flags set", async function () {
      await expect(
        bioLedger.storeData(sensorId, ipfsCid, dataHash, true, false)
      )
        .to.emit(bioLedger, "AlertTriggered")
        .withArgs(0, sensorId, "Anomaly detected and sensor untrusted");
    });
  });

  describe("getReading", function () {
    it("Should retrieve a stored reading by ID", async function () {
      const sensorId = "S001";
      const ipfsCid = "QmTestCid";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test"));

      await bioLedger.storeData(sensorId, ipfsCid, dataHash, false, true);

      const reading = await bioLedger.getReading(0);
      expect(reading.sensorId).to.equal(sensorId);
      expect(reading.ipfsCid).to.equal(ipfsCid);
      expect(reading.dataHash).to.equal(dataHash);
      expect(reading.isAnomaly).to.equal(false);
      expect(reading.isTrusted).to.equal(true);
    });

    it("Should revert for non-existent reading", async function () {
      await expect(bioLedger.getReading(99)).to.be.revertedWith(
        "Reading does not exist"
      );
    });
  });

  describe("detectViolation", function () {
    const sensorId = "S001";
    const ipfsCid = "QmTestCid";
    const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test"));

    it("Should return no violation for normal trusted reading", async function () {
      await bioLedger.storeData(sensorId, ipfsCid, dataHash, false, true);
      const [violated, reason] = await bioLedger.detectViolation(0);
      expect(violated).to.equal(false);
      expect(reason).to.equal("");
    });

    it("Should return violation for anomaly reading", async function () {
      await bioLedger.storeData(sensorId, ipfsCid, dataHash, true, true);
      const [violated, reason] = await bioLedger.detectViolation(0);
      expect(violated).to.equal(true);
      expect(reason).to.equal("Anomaly detected in sensor reading");
    });

    it("Should return violation for untrusted reading", async function () {
      await bioLedger.storeData(sensorId, ipfsCid, dataHash, false, false);
      const [violated, reason] = await bioLedger.detectViolation(0);
      expect(violated).to.equal(true);
      expect(reason).to.equal("Sensor reading failed trust verification");
    });

    it("Should return combined violation reason", async function () {
      await bioLedger.storeData(sensorId, ipfsCid, dataHash, true, false);
      const [violated, reason] = await bioLedger.detectViolation(0);
      expect(violated).to.equal(true);
      expect(reason).to.equal("Anomaly detected and sensor untrusted");
    });

    it("Should revert for non-existent reading", async function () {
      await expect(bioLedger.detectViolation(0)).to.be.revertedWith(
        "Reading does not exist"
      );
    });
  });

  describe("getReadingCount", function () {
    it("Should accurately reflect stored reading count", async function () {
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test"));
      for (let i = 0; i < 3; i++) {
        await bioLedger.storeData(
          `S00${i + 1}`,
          "QmTestCid",
          dataHash,
          false,
          true
        );
      }
      expect(await bioLedger.getReadingCount()).to.equal(3);
    });
  });
});
