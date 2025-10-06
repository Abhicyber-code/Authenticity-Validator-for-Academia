import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Institution } from './institution.entity';
import { VerificationLog } from './verification-log.entity';

export enum CertificateStatus {
  DRAFT = 'draft',
  ISSUED = 'issued',
  REVOKED = 'revoked',
  EXPIRED = 'expired',
}

export enum CertificateType {
  DEGREE = 'degree',
  DIPLOMA = 'diploma',
  CERTIFICATE = 'certificate',
  TRANSCRIPT = 'transcript',
  MARKSHEET = 'marksheet',
}

@Entity('certificates')
@Index(['documentHash'], { unique: true })
@Index(['blockchainTxHash'])
@Index(['status'])
@Index(['issuerId'])
@Index(['recipientId'])
export class Certificate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({
    type: 'enum',
    enum: CertificateType,
    default: CertificateType.CERTIFICATE,
  })
  type!: CertificateType;

  @Column({
    type: 'enum',
    enum: CertificateStatus,
    default: CertificateStatus.DRAFT,
  })
  status!: CertificateStatus;

  // Blockchain and IPFS data
  @Column({ type: 'varchar', length: 66, unique: true })
  documentHash!: string;

  @Column({ type: 'varchar', length: 255 })
  ipfsHash!: string;

  @Column({ type: 'varchar', length: 66, nullable: true })
  blockchainTxHash?: string;

  @Column({ type: 'bigint', nullable: true })
  blockNumber?: number;

  @Column({ type: 'varchar', length: 42, nullable: true })
  contractAddress?: string;

  // Certificate data
  @Column({ type: 'varchar', length: 255 })
  studentName!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  studentId?: string;

  @Column({ type: 'varchar', length: 255 })
  courseName!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  courseCode?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  grade?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  cgpa?: string;

  @Column({ type: 'date' })
  issueDate!: Date;

  @Column({ type: 'date', nullable: true })
  completionDate?: Date;

  @Column({ type: 'date', nullable: true })
  expiryDate?: Date;

  // OCR and AI analysis data
  @Column({ type: 'jsonb', nullable: true })
  ocrData?: {
    extractedText: string;
    confidence: number;
    textBlocks: Array<{
      text: string;
      confidence: number;
      bbox: { x1: number; y1: number; x2: number; y2: number };
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  fraudAnalysis?: {
    riskScore: number;
    riskLevel: 'low' | 'medium' | 'high';
    anomalies: Array<{
      type: string;
      description: string;
      severity: 'low' | 'medium' | 'high';
    }>;
    entities: Record<string, string[]>;
  };

  // File information
  @Column({ type: 'varchar', length: 255 })
  originalFileName!: string;

  @Column({ type: 'varchar', length: 50 })
  fileFormat!: string;

  @Column({ type: 'bigint' })
  fileSize!: number;

  // QR code data
  @Column({ type: 'text', nullable: true })
  qrCodeData?: string;

  @Column({ type: 'text', nullable: true })
  qrCodeImage?: string;

  // Additional metadata
  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  revocationReason?: string;

  @Column({ type: 'timestamp', nullable: true })
  revokedAt?: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.issuedCertificates)
  @JoinColumn({ name: 'issuerId' })
  issuer!: User;

  @Column({ type: 'uuid' })
  issuerId!: string;

  @ManyToOne(() => User, (user) => user.receivedCertificates, { nullable: true })
  @JoinColumn({ name: 'recipientId' })
  recipient?: User;

  @Column({ type: 'uuid', nullable: true })
  recipientId?: string;

  @ManyToOne(() => Institution, (institution) => institution.certificates)
  @JoinColumn({ name: 'institutionId' })
  institution!: Institution;

  @Column({ type: 'uuid' })
  institutionId!: string;

  @OneToMany(() => VerificationLog, (log) => log.certificate)
  verificationLogs!: VerificationLog[];

  // Virtual fields
  get isValid(): boolean {
    return (
      this.status === CertificateStatus.ISSUED &&
      (!this.expiryDate || this.expiryDate > new Date())
    );
  }

  get isRevoked(): boolean {
    return this.status === CertificateStatus.REVOKED;
  }

  get isExpired(): boolean {
    return this.expiryDate ? this.expiryDate <= new Date() : false;
  }

  get verificationUrl(): string {
    return `${process.env.FRONTEND_URL}/verify/${this.documentHash}`;
  }
}