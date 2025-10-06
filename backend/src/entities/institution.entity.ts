import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Certificate } from './certificate.entity';
import { User } from './user.entity';

export enum InstitutionType {
  UNIVERSITY = 'university',
  COLLEGE = 'college',
  SCHOOL = 'school',
  INSTITUTE = 'institute',
  ACADEMY = 'academy',
  CENTER = 'center',
}

export enum InstitutionStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING_VERIFICATION = 'pending_verification',
}

@Entity('institutions')
@Index(['domain'], { unique: true })
@Index(['registrationNumber'], { unique: true })
@Index(['status'])
export class Institution {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  domain!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  registrationNumber!: string;

  @Column({
    type: 'enum',
    enum: InstitutionType,
    default: InstitutionType.UNIVERSITY,
  })
  type!: InstitutionType;

  @Column({
    type: 'enum',
    enum: InstitutionStatus,
    default: InstitutionStatus.PENDING_VERIFICATION,
  })
  status!: InstitutionStatus;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email?: string;

  // Address information
  @Column({ type: 'text' })
  address!: string;

  @Column({ type: 'varchar', length: 100 })
  city!: string;

  @Column({ type: 'varchar', length: 100 })
  state!: string;

  @Column({ type: 'varchar', length: 100 })
  country!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  postalCode?: string;

  // Blockchain and verification data
  @Column({ type: 'varchar', length: 42, nullable: true })
  walletAddress?: string;

  @Column({ type: 'text', nullable: true })
  publicKey?: string;

  @Column({ type: 'text', nullable: true })
  digitalSignature?: string;

  // Accreditation and verification
  @Column({ type: 'varchar', length: 255, nullable: true })
  accreditationBody?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  accreditationNumber?: string;

  @Column({ type: 'date', nullable: true })
  accreditationExpiryDate?: Date;

  @Column({ type: 'jsonb', nullable: true })
  verificationDocuments?: Array<{
    type: string;
    url: string;
    hash: string;
    uploadedAt: Date;
  }>;

  // Branding and customization
  @Column({ type: 'text', nullable: true })
  logoUrl?: string;

  @Column({ type: 'text', nullable: true })
  bannerUrl?: string;

  @Column({ type: 'jsonb', nullable: true })
  brandingColors?: {
    primary: string;
    secondary: string;
    accent: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  certificateTemplate?: {
    templateId: string;
    customFields: Record<string, any>;
    styling: Record<string, any>;
  };

  // Statistics
  @Column({ type: 'integer', default: 0 })
  totalCertificatesIssued!: number;

  @Column({ type: 'integer', default: 0 })
  totalStudents!: number;

  @Column({ type: 'integer', default: 0 })
  totalVerifications!: number;

  // Settings and preferences
  @Column({ type: 'jsonb', nullable: true })
  settings?: {
    autoApproval: boolean;
    requireStudentVerification: boolean;
    allowBulkIssue: boolean;
    notificationPreferences: Record<string, boolean>;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Column({ type: 'timestamp', nullable: true })
  verifiedAt?: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Relations
  @OneToMany(() => Certificate, (certificate) => certificate.institution)
  certificates!: Certificate[];

  @OneToMany(() => User, (user) => user.institutionId)
  users!: User[];

  // Virtual fields
  get isVerified(): boolean {
    return !!this.verifiedAt && this.status === InstitutionStatus.ACTIVE;
  }

  get isActive(): boolean {
    return this.status === InstitutionStatus.ACTIVE;
  }

  get fullAddress(): string {
    return `${this.address}, ${this.city}, ${this.state}, ${this.country}${
      this.postalCode ? ` ${this.postalCode}` : ''
    }`;
  }
}