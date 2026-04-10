const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying BioLedger contract...");

  const BioLedger = await hre.ethers.getContractFactory("BioLedger");
  const bioLedger = await BioLedger.deploy();

  await bioLedger.waitForDeployment();

  const address = await bioLedger.getAddress();
  console.log(`BioLedger deployed to: ${address}`);

  // Save the contract address for the backend to use
  const addressData = {
    address: address,
    network: hre.network.name,
    deployedAt: new Date().toISOString(),
  };

  const outputPath = path.join(__dirname, "../../backend/contract_address.json");
  fs.writeFileSync(outputPath, JSON.stringify(addressData, null, 2));
  console.log(`Contract address saved to: ${outputPath}`);

  return address;
}

main()
  .then((address) => {
    console.log("Deployment successful:", address);
    process.exit(0);
  })
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });
