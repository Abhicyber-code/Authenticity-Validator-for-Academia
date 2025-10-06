import { registerAs } from '@nestjs/config';

export const blockchainConfig = registerAs('blockchain', () => ({
  network: process.env.BLOCKCHAIN_NETWORK || 'localhost',
  rpcUrl: process.env.BLOCKCHAIN_RPC_URL || 'http://localhost:8545',
  privateKey: process.env.PRIVATE_KEY,
  contractAddress: process.env.CONTRACT_ADDRESS,
}));