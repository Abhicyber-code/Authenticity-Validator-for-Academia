import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { create as createIPFS, IPFSHTTPClient } from 'ipfs-http-client';
import * as crypto from 'crypto';

@Injectable()
export class IPFSService {
  private ipfs: IPFSHTTPClient;

  constructor(private readonly configService: ConfigService) {
    this.initializeIPFS();
  }

  private initializeIPFS(): void {
    try {
      const ipfsUrl = this.configService.get<string>('IPFS_URL', 'http://localhost:5001');
      const ipfsApiKey = this.configService.get<string>('IPFS_API_KEY');
      const ipfsApiSecret = this.configService.get<string>('IPFS_API_SECRET');

      const options: any = {
        url: ipfsUrl,
        timeout: 60000, // 60 seconds
      };

      // Add authentication if provided (for services like Infura)
      if (ipfsApiKey && ipfsApiSecret) {
        const auth = Buffer.from(`${ipfsApiKey}:${ipfsApiSecret}`).toString('base64');
        options.headers = {
          authorization: `Basic ${auth}`,
        };
      }

      this.ipfs = createIPFS(options);
      console.log('IPFS service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize IPFS service:', error);
      throw error;
    }
  }

  async uploadFile(buffer: Buffer, filename: string): Promise<string> {
    try {
      // Generate a unique filename to prevent conflicts
      const fileExtension = filename.split('.').pop() || '';
      const uniqueFilename = `${crypto.randomUUID()}.${fileExtension}`;

      const file = {
        path: uniqueFilename,
        content: buffer,
      };

      const result = await this.ipfs.add(file, {
        pin: true,
        wrapWithDirectory: false,
        hashAlg: 'sha2-256',
      });

      console.log(`File uploaded to IPFS: ${result.cid.toString()}`);
      return result.cid.toString();
    } catch (error) {
      console.error('Failed to upload file to IPFS:', error);
      throw new Error(`IPFS upload failed: ${(error as Error).message}`);
    }
  }

  async uploadJSON(data: any): Promise<string> {
    try {
      const jsonString = JSON.stringify(data, null, 2);
      const buffer = Buffer.from(jsonString, 'utf8');

      const result = await this.ipfs.add(buffer, {
        pin: true,
        wrapWithDirectory: false,
        hashAlg: 'sha2-256',
      });

      console.log(`JSON data uploaded to IPFS: ${result.cid.toString()}`);
      return result.cid.toString();
    } catch (error) {
      console.error('Failed to upload JSON to IPFS:', error);
      throw new Error(`IPFS JSON upload failed: ${(error as Error).message}`);
    }
  }

  async retrieveFile(hash: string): Promise<Buffer> {
    try {
      const chunks: Uint8Array[] = [];
      
      for await (const chunk of this.ipfs.cat(hash)) {
        chunks.push(chunk);
      }

      const buffer = Buffer.concat(chunks);
      console.log(`File retrieved from IPFS: ${hash}`);
      return buffer;
    } catch (error) {
      console.error('Failed to retrieve file from IPFS:', error);
      throw new Error(`IPFS retrieval failed: ${(error as Error).message}`);
    }
  }

  async retrieveJSON(hash: string): Promise<any> {
    try {
      const buffer = await this.retrieveFile(hash);
      const jsonString = buffer.toString('utf8');
      const data = JSON.parse(jsonString);

      console.log(`JSON data retrieved from IPFS: ${hash}`);
      return data;
    } catch (error) {
      console.error('Failed to retrieve JSON from IPFS:', error);
      throw new Error(`IPFS JSON retrieval failed: ${(error as Error).message}`);
    }
  }

  async pinFile(hash: string): Promise<void> {
    try {
      await this.ipfs.pin.add(hash);
      console.log(`File pinned to IPFS: ${hash}`);
    } catch (error) {
      console.error('Failed to pin file to IPFS:', error);
      throw new Error(`IPFS pinning failed: ${(error as Error).message}`);
    }
  }

  async unpinFile(hash: string): Promise<void> {
    try {
      await this.ipfs.pin.rm(hash);
      console.log(`File unpinned from IPFS: ${hash}`);
    } catch (error) {
      console.error('Failed to unpin file from IPFS:', error);
      throw new Error(`IPFS unpinning failed: ${(error as Error).message}`);
    }
  }

  async getFileInfo(hash: string): Promise<{ size: number; type: string }> {
    try {
      const stats = await this.ipfs.files.stat(`/ipfs/${hash}`);
      
      return {
        size: stats.size,
        type: stats.type,
      };
    } catch (error) {
      console.error('Failed to get file info from IPFS:', error);
      throw new Error(`IPFS file info retrieval failed: ${(error as Error).message}`);
    }
  }

  async isFileAvailable(hash: string): Promise<boolean> {
    try {
      await this.getFileInfo(hash);
      return true;
    } catch (error) {
      return false;
    }
  }

  async uploadCertificateData(certificateData: any): Promise<string> {
    try {
      // Create a structured certificate metadata object
      const metadata = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        certificate: {
          title: certificateData.title,
          type: certificateData.type,
          studentName: certificateData.studentName,
          studentId: certificateData.studentId,
          courseName: certificateData.courseName,
          courseCode: certificateData.courseCode,
          grade: certificateData.grade,
          cgpa: certificateData.cgpa,
          issueDate: certificateData.issueDate,
          completionDate: certificateData.completionDate,
          expiryDate: certificateData.expiryDate,
        },
        institution: {
          name: certificateData.institutionName,
          domain: certificateData.institutionDomain,
          address: certificateData.institutionAddress,
        },
        blockchain: {
          documentHash: certificateData.documentHash,
          transactionHash: certificateData.transactionHash,
          network: certificateData.network,
        },
        metadata: certificateData.metadata,
      };

      return await this.uploadJSON(metadata);
    } catch (error) {
      console.error('Failed to upload certificate data to IPFS:', error);
      throw new Error(`Certificate data upload failed: ${(error as Error).message}`);
    }
  }

  async retrieveCertificateData(hash: string): Promise<any> {
    try {
      const data = await this.retrieveJSON(hash);
      
      // Validate that it's a certificate metadata object
      if (!data.certificate || !data.institution || !data.blockchain) {
        throw new Error('Invalid certificate metadata structure');
      }

      return data;
    } catch (error) {
      console.error('Failed to retrieve certificate data from IPFS:', error);
      throw new Error(`Certificate data retrieval failed: ${(error as Error).message}`);
    }
  }

  async getGatewayUrl(hash: string): Promise<string> {
    const gateway = this.configService.get<string>('IPFS_GATEWAY', 'https://ipfs.io/ipfs');
    return `${gateway}/${hash}`;
  }

  async healthCheck(): Promise<{ status: string; peerId?: string; version?: string }> {
    try {
      const id = await this.ipfs.id();
      const version = await this.ipfs.version();

      return {
        status: 'healthy',
        peerId: id.id.toString(),
        version: version.version,
      };
    } catch (error) {
      console.error('IPFS health check failed:', error);
      return {
        status: 'unhealthy',
      };
    }
  }

  async listPinnedFiles(): Promise<string[]> {
    try {
      const pinnedFiles: string[] = [];
      
      for await (const { cid } of this.ipfs.pin.ls()) {
        pinnedFiles.push(cid.toString());
      }

      return pinnedFiles;
    } catch (error) {
      console.error('Failed to list pinned files:', error);
      throw new Error(`IPFS pinned files listing failed: ${(error as Error).message}`);
    }
  }

  async calculateStorageCost(sizeInBytes: number): Promise<{ estimatedCost: number; currency: string }> {
    // This is a placeholder for storage cost calculation
    // In a real implementation, you might integrate with IPFS storage services pricing
    const costPerMB = 0.001; // Example: $0.001 per MB per month
    const sizeInMB = sizeInBytes / (1024 * 1024);
    const estimatedCost = sizeInMB * costPerMB;

    return {
      estimatedCost: parseFloat(estimatedCost.toFixed(6)),
      currency: 'USD',
    };
  }
}