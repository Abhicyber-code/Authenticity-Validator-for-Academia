export interface VerificationResult {
  isValid: boolean;
  certificate: {
    id: string;
    title: string;
    studentName: string;
    issueDate: Date;
    institution: {
      name: string;
      domain: string;
    };
  } | null;
  blockchainProof: {
    transactionHash: string;
    blockNumber: number;
    timestamp: Date;
    networkName: string;
  } | null;
  fraudAnalysis: {
    riskScore: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    anomalies: string[];
  } | null;
  verificationCount: number;
  lastVerified: Date | null;
  errorMessage?: string;
}