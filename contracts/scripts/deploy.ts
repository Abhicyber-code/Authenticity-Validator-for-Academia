import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log("🚀 Starting Bramha Certificate Registry deployment...");

  // Get the contract factory
  const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
  
  // Deploy the contract
  console.log("📄 Deploying CertificateRegistry contract...");
  const certificateRegistry = await CertificateRegistry.deploy();
  
  await certificateRegistry.waitForDeployment();
  
  const contractAddress = await certificateRegistry.getAddress();
  console.log(`✅ CertificateRegistry deployed to: ${contractAddress}`);

  // Get deployment details
  const network = await ethers.provider.getNetwork();
  const deployer = await ethers.provider.getSigner();
  const deployerAddress = await deployer.getAddress();
  
  console.log(`🌐 Network: ${network.name} (Chain ID: ${network.chainId})`);
  console.log(`👤 Deployer: ${deployerAddress}`);

  // Save deployment information
  const deploymentInfo = {
    network: network.name,
    chainId: Number(network.chainId),
    contractAddress: contractAddress,
    deployer: deployerAddress,
    deployedAt: new Date().toISOString(),
    blockNumber: await ethers.provider.getBlockNumber(),
    transactionHash: certificateRegistry.deploymentTransaction()?.hash,
  };

  // Create deployments directory if it doesn't exist
  const deploymentsDir = "./deployments";
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // Save deployment info to file
  const deploymentFile = `${deploymentsDir}/${network.name}.json`;
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`📝 Deployment info saved to: ${deploymentFile}`);

  // Register some demo institutions for development
  if (network.name === "localhost" || network.name === "hardhat") {
    console.log("\n🏛️ Registering demo institutions...");
    
    const demoInstitutions = [
      {
        name: "Mumbai University",
        domain: "mu.ac.in",
        publicKey: "demo-public-key-1",
        metadata: JSON.stringify({
          type: "University",
          location: "Mumbai, India",
          established: 1857,
          accreditation: "UGC",
        }),
      },
      {
        name: "Indian Institute of Technology Bombay",
        domain: "iitb.ac.in",
        publicKey: "demo-public-key-2",
        metadata: JSON.stringify({
          type: "Institute of National Importance",
          location: "Mumbai, India",
          established: 1958,
          accreditation: "NIRF",
        }),
      },
      {
        name: "Pune University",
        domain: "unipune.ac.in",
        publicKey: "demo-public-key-3",
        metadata: JSON.stringify({
          type: "University",
          location: "Pune, India",
          established: 1949,
          accreditation: "UGC",
        }),
      },
    ];

    // Generate demo addresses for institutions
    const demoAddresses = [
      "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
      "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
      "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    ];

    for (let i = 0; i < demoInstitutions.length; i++) {
      const institution = demoInstitutions[i];
      const institutionAddress = demoAddresses[i];
      
      try {
        const tx = await certificateRegistry.registerInstitution(
          institutionAddress,
          institution.name,
          institution.domain,
          institution.publicKey,
          institution.metadata
        );
        await tx.wait();
        console.log(`✅ Registered: ${institution.name} at ${institutionAddress}`);
      } catch (error) {
        console.error(`❌ Failed to register ${institution.name}:`, error);
      }
    }
  }

  // Generate TypeScript types and interfaces
  console.log("\n🔧 Generating TypeScript interfaces...");
  const contractInterface = certificateRegistry.interface;
  const interfaceFile = "./types/CertificateRegistry.ts";
  
  // Create types directory if it doesn't exist
  const typesDir = "./types";
  if (!fs.existsSync(typesDir)) {
    fs.mkdirSync(typesDir, { recursive: true });
  }

  // Generate TypeScript interface
  const tsInterface = `
// Auto-generated TypeScript interfaces for CertificateRegistry contract
// Generated at: ${new Date().toISOString()}

export interface Certificate {
  documentHash: string;
  ipfsHash: string;
  issuer: string;
  recipient: string;
  issuedAt: bigint;
  expiresAt: bigint;
  isRevoked: boolean;
  revokedAt: bigint;
  metadata: string;
  version: number;
}

export interface Institution {
  name: string;
  domain: string;
  isActive: boolean;
  registeredAt: bigint;
  publicKey: string;
  metadata: string;
}

export interface ContractDeployment {
  network: string;
  chainId: number;
  contractAddress: string;
  deployer: string;
  deployedAt: string;
  blockNumber: number;
  transactionHash?: string;
}

export const CONTRACT_ADDRESS = "${contractAddress}";
export const CONTRACT_ABI = ${JSON.stringify(contractInterface.format("json"), null, 2)};
`;

  fs.writeFileSync(interfaceFile, tsInterface);
  console.log(`📝 TypeScript interfaces saved to: ${interfaceFile}`);

  // Display summary
  console.log("\n🎉 Deployment completed successfully!");
  console.log("=".repeat(50));
  console.log(`Contract Address: ${contractAddress}`);
  console.log(`Network: ${network.name}`);
  console.log(`Chain ID: ${network.chainId}`);
  console.log(`Deployer: ${deployerAddress}`);
  console.log("=".repeat(50));

  return {
    contractAddress,
    deploymentInfo,
  };
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main()
  .then((result) => {
    console.log("✅ Deployment script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });