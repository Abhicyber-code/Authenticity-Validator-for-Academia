import { registerAs } from '@nestjs/config';

export const ipfsConfig = registerAs('ipfs', () => ({
  apiUrl: process.env.IPFS_API_URL || 'http://localhost:5001',
  gatewayUrl: process.env.IPFS_GATEWAY_URL || 'http://localhost:8080',
}));