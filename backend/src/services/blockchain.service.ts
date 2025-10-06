import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import * as fs from 'fs';
import * as path from 'path';

interface CertificateData {
  issuer: string;
  studentName: string;
  title: string;
  type: string;
  courseName: string;
  courseCode?: string;
  grade?: string;
  cgpa?: number;
  issueDate: Date;
  completionDate?: Date;
  expiryDate?: Date;
  documentHash: string;
  ipfsHash: string;
  metadata?: Record<string, any>;
}

interface BlockchainProof {
  transactionHash: string;
  blockNumber: number;
  timestamp: Date;
  networkName: string;
}

@Injectable()
export class BlockchainService {
  private provider: ethers.JsonRpcProvider;
  private contract: ethers.Contract;
  private wallet: ethers.Wallet;

  constructor(private readonly configService: ConfigService) {
    this.initializeBlockchain();
  }

  private async initializeBlockchain(): Promise<void> {
    try {
      // Initialize provider
      const rpcUrl = this.configService.get<string>('BLOCKCHAIN_RPC_URL', 'http://localhost:8545');
      this.provider = new ethers.JsonRpcProvider(rpcUrl);

      // Initialize wallet
      const privateKey = this.configService.get<string>('BLOCKCHAIN_PRIVATE_KEY');
      if (!privateKey) {
        throw new Error('BLOCKCHAIN_PRIVATE_KEY not configured');
      }
      this.wallet = new ethers.Wallet(privateKey, this.provider);

      // Load contract ABI and address
      const contractAddress = this.configService.get<string>('CONTRACT_ADDRESS');
      if (!contractAddress) {
        throw new Error('CONTRACT_ADDRESS not configured');
      }

      // Load ABI from compiled contract
      const abiPath = path.join(__dirname, '../../contracts/artifacts/contracts/CertificateRegistry.sol/CertificateRegistry.json');
      let abi: any[];

      try {
        const contractJson = JSON.parse(fs.readFileSync(abiPath, 'utf8'));
        abi = contractJson.abi;
      } catch (error) {
        console.warn('Could not load contract ABI from file, using fallback ABI');
        abi = this.getFallbackABI();
      }

      this.contract = new ethers.Contract(contractAddress, abi, this.wallet);

      console.log('Blockchain service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize blockchain service:', error);
      throw error;
    }
  }

  async issueCertificate(
    issuerAddress: string,
    documentHash: string,
    ipfsHash: string,
    certificateData: CertificateData,
  ): Promise<string> {
    try {
      // Ensure the issuer is authorized (institution wallet)
      await this.ensureInstitutionAuthorized(issuerAddress);

      // Create certificate metadata hash
      const metadataHash = ethers.keccak256(
        ethers.toUtf8Bytes(JSON.stringify({
          title: certificateData.title,
          studentName: certificateData.studentName,
          courseName: certificateData.courseName,
          issueDate: certificateData.issueDate.toISOString(),
          metadata: certificateData.metadata,
        }))
      );

      // Issue certificate on blockchain
      const tx = await this.contract.issueCertificate(
        documentHash,
        ipfsHash,
        metadataHash,
        certificateData.studentName,
        certificateData.title,
        Math.floor(certificateData.issueDate.getTime() / 1000), // Convert to Unix timestamp
        certificateData.expiryDate ? Math.floor(certificateData.expiryDate.getTime() / 1000) : 0,
      );

      await tx.wait();

      console.log(`Certificate issued on blockchain: ${tx.hash}`);
      return tx.hash;
    } catch (error) {
      console.error('Failed to issue certificate on blockchain:', error);
      throw new Error(`Blockchain certificate issuance failed: ${(error as Error).message}`);
    }
  }

  async verifyCertificate(documentHash: string): Promise<BlockchainProof | null> {
    try {
      // Get certificate from blockchain
      const certificate = await this.contract.certificates(documentHash);

      if (!certificate.exists) {
        return null;
      }

      // Get transaction details
      const filter = this.contract.filters.CertificateIssued(documentHash);
      const events = await this.contract.queryFilter(filter);

      if (events.length === 0) {
        return null;
      }

      const event = events[0];
      const block = await this.provider.getBlock(event.blockNumber);

      if (!block) {
        return null;
      }

      return {
        transactionHash: event.transactionHash,
        blockNumber: event.blockNumber,
        timestamp: new Date(block.timestamp * 1000),
        networkName: this.configService.get<string>('BLOCKCHAIN_NETWORK_NAME', 'localhost'),
      };
    } catch (error) {
      console.error('Failed to verify certificate on blockchain:', error);
      return null;
    }
  }

  async revokeCertificate(documentHash: string, revokerAddress: string): Promise<string> {
    try {
      // Ensure the revoker is authorized
      await this.ensureInstitutionAuthorized(revokerAddress);

      // Revoke certificate on blockchain
      const tx = await this.contract.revokeCertificate(documentHash);
      await tx.wait();

      console.log(`Certificate revoked on blockchain: ${tx.hash}`);
      return tx.hash;
    } catch (error) {
      console.error('Failed to revoke certificate on blockchain:', error);
      throw new Error(`Blockchain certificate revocation failed: ${(error as Error).message}`);
    }
  }

  async getCertificateDetails(documentHash: string): Promise<any> {
    try {
      const certificate = await this.contract.certificates(documentHash);
      
      if (!certificate.exists) {
        return null;
      }

      return {
        documentHash,
        ipfsHash: certificate.ipfsHash,
        metadataHash: certificate.metadataHash,
        issuer: certificate.issuer,
        studentName: certificate.studentName,
        title: certificate.title,
        issueDate: new Date(certificate.issueDate * 1000),
        expiryDate: certificate.expiryDate > 0 ? new Date(certificate.expiryDate * 1000) : null,
        isRevoked: certificate.isRevoked,
        revokedAt: certificate.revokedAt > 0 ? new Date(certificate.revokedAt * 1000) : null,
      };
    } catch (error) {
      console.error('Failed to get certificate details from blockchain:', error);
      return null;
    }
  }

  async isInstitutionAuthorized(institutionAddress: string): Promise<boolean> {
    try {
      return await this.contract.authorizedInstitutions(institutionAddress);
    } catch (error) {
      console.error('Failed to check institution authorization:', error);
      return false;
    }
  }

  async authorizeInstitution(institutionAddress: string): Promise<string> {
    try {
      const tx = await this.contract.authorizeInstitution(institutionAddress);
      await tx.wait();

      console.log(`Institution authorized on blockchain: ${tx.hash}`);
      return tx.hash;
    } catch (error) {
      console.error('Failed to authorize institution on blockchain:', error);
      throw new Error(`Blockchain institution authorization failed: ${(error as Error).message}`);
    }
  }

  async revokeInstitutionAuthorization(institutionAddress: string): Promise<string> {
    try {
      const tx = await this.contract.revokeInstitutionAuthorization(institutionAddress);
      await tx.wait();

      console.log(`Institution authorization revoked on blockchain: ${tx.hash}`);
      return tx.hash;
    } catch (error) {
      console.error('Failed to revoke institution authorization on blockchain:', error);
      throw new Error(`Blockchain institution authorization revocation failed: ${(error as Error).message}`);
    }
  }

  async getNetworkInfo(): Promise<{ chainId: number; networkName: string; blockNumber: number }> {
    try {
      const network = await this.provider.getNetwork();
      const blockNumber = await this.provider.getBlockNumber();

      return {
        chainId: Number(network.chainId),
        networkName: network.name || 'unknown',
        blockNumber,
      };
    } catch (error) {
      console.error('Failed to get network info:', error);
      throw error;
    }
  }

  private async ensureInstitutionAuthorized(institutionAddress: string): Promise<void> {
    const isAuthorized = await this.isInstitutionAuthorized(institutionAddress);
    if (!isAuthorized) {
      throw new Error(`Institution ${institutionAddress} is not authorized to issue certificates`);
    }
  }

  private getFallbackABI(): any[] {
    // Fallback ABI with essential functions
    return [
      {
        "inputs": [
          {"name": "documentHash", "type": "string"},
          {"name": "ipfsHash", "type": "string"},
          {"name": "metadataHash", "type": "bytes32"},
          {"name": "studentName", "type": "string"},
          {"name": "title", "type": "string"},
          {"name": "issueDate", "type": "uint256"},
          {"name": "expiryDate", "type": "uint256"}
        ],
        "name": "issueCertificate",
        "type": "function"
      },
      {
        "inputs": [{"name": "documentHash", "type": "string"}],
        "name": "revokeCertificate",
        "type": "function"
      },
      {
        "inputs": [{"name": "", "type": "string"}],
        "name": "certificates",
        "outputs": [
          {"name": "documentHash", "type": "string"},
          {"name": "ipfsHash", "type": "string"},
          {"name": "metadataHash", "type": "bytes32"},
          {"name": "issuer", "type": "address"},
          {"name": "studentName", "type": "string"},
          {"name": "title", "type": "string"},
          {"name": "issueDate", "type": "uint256"},
          {"name": "expiryDate", "type": "uint256"},
          {"name": "isRevoked", "type": "bool"},
          {"name": "revokedAt", "type": "uint256"},
          {"name": "exists", "type": "bool"}
        ],
        "type": "function"
      },
      {
        "inputs": [{"name": "institution", "type": "address"}],
        "name": "authorizeInstitution",
        "type": "function"
      },
      {
        "inputs": [{"name": "institution", "type": "address"}],
        "name": "revokeInstitutionAuthorization",
        "type": "function"
      },
      {
        "inputs": [{"name": "", "type": "address"}],
        "name": "authorizedInstitutions",
        "outputs": [{"name": "", "type": "bool"}],
        "type": "function"
      },
      {
        "anonymous": false,
        "inputs": [
          {"indexed": true, "name": "documentHash", "type": "string"},
          {"indexed": true, "name": "issuer", "type": "address"},
          {"indexed": false, "name": "studentName", "type": "string"},
          {"indexed": false, "name": "title", "type": "string"}
        ],
        "name": "CertificateIssued",
        "type": "event"
      },
      {
        "anonymous": false,
        "inputs": [
          {"indexed": true, "name": "documentHash", "type": "string"},
          {"indexed": true, "name": "revoker", "type": "address"}
        ],
        "name": "CertificateRevoked",
        "type": "event"
      }
    ];
  }
}