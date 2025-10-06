import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions, Like } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as QRCode from 'qrcode';
import { Certificate, CertificateStatus, CertificateType } from '../entities/certificate.entity';
import { User } from '../entities/user.entity';
import { Institution } from '../entities/institution.entity';
import { BlockchainService } from './blockchain.service';
import { IPFSService } from './ipfs.service';
import { EmailService } from './email.service';
import { IssueCertificateDto } from '../dtos/certificate/issue-certificate.dto';
import { CertificateFilterDto } from '../dtos/certificate/certificate-filter.dto';
import { VerificationResult } from '../interfaces/verification-result.interface';

@Injectable()
export class CertificateService {
  constructor(
    @InjectRepository(Certificate)
    private readonly certificateRepository: Repository<Certificate>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Institution)
    private readonly institutionRepository: Repository<Institution>,
    private readonly blockchainService: BlockchainService,
    private readonly ipfsService: IPFSService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  async issueCertificate(
    issuerId: string,
    issueCertificateDto: IssueCertificateDto,
    file: Express.Multer.File,
  ): Promise<Certificate> {
    const issuer = await this.userRepository.findOne({
      where: { id: issuerId },
      relations: ['institution'],
    });

    if (!issuer || !issuer.institution) {
      throw new ForbiddenException('Only verified institution users can issue certificates');
    }

    if (!issuer.institution.isVerified) {
      throw new ForbiddenException('Institution must be verified to issue certificates');
    }

    // Generate document hash
    const documentHash = crypto.createHash('sha256').update(file.buffer).digest('hex');

    // Check for duplicate certificate
    const existingCertificate = await this.certificateRepository.findOne({
      where: { documentHash },
    });

    if (existingCertificate) {
      throw new BadRequestException('Certificate with this document already exists');
    }

    // Upload to IPFS
    const ipfsHash = await this.ipfsService.uploadFile(file.buffer, file.originalname);

    // Create certificate metadata
    const certificateData = {
      issuer: issuer.institution.walletAddress,
      studentName: issueCertificateDto.studentName,
      title: issueCertificateDto.title,
      type: issueCertificateDto.type,
      courseName: issueCertificateDto.courseName,
      courseCode: issueCertificateDto.courseCode,
      grade: issueCertificateDto.grade,
      cgpa: issueCertificateDto.cgpa,
      issueDate: issueCertificateDto.issueDate,
      completionDate: issueCertificateDto.completionDate,
      expiryDate: issueCertificateDto.expiryDate,
      documentHash,
      ipfsHash,
      metadata: issueCertificateDto.metadata,
    };

    // Issue on blockchain
    const txHash = await this.blockchainService.issueCertificate(
      issuer.institution.walletAddress,
      documentHash,
      ipfsHash,
      certificateData,
    );

    // Create certificate record
    const certificate = this.certificateRepository.create({
      title: issueCertificateDto.title,
      type: issueCertificateDto.type,
      studentName: issueCertificateDto.studentName,
      studentId: issueCertificateDto.studentId,
      courseName: issueCertificateDto.courseName,
      courseCode: issueCertificateDto.courseCode,
      grade: issueCertificateDto.grade,
      cgpa: issueCertificateDto.cgpa,
      issueDate: issueCertificateDto.issueDate,
      completionDate: issueCertificateDto.completionDate,
      expiryDate: issueCertificateDto.expiryDate,
      documentHash,
      ipfsHash,
      blockchainTxHash: txHash,
      status: CertificateStatus.ISSUED,
      issuerId,
      institutionId: issuer.institutionId,
      metadata: issueCertificateDto.metadata,
      verificationCount: 0,
    });

    const savedCertificate = await this.certificateRepository.save(certificate);

    // Generate verification URL and QR code
    const verificationUrl = `${this.configService.get<string>('FRONTEND_URL')}/verify/${documentHash}`;
    savedCertificate.verificationUrl = verificationUrl;
    savedCertificate.qrCodeData = verificationUrl;

    await this.certificateRepository.save(savedCertificate);

    // Send notification email
    try {
      await this.emailService.sendCertificateIssuedNotification(
        issuer.email,
        savedCertificate.title,
        savedCertificate.studentName,
        verificationUrl,
      );
    } catch (error) {
      console.warn('Failed to send certificate issued email:', (error as Error).message);
    }

    return savedCertificate;
  }

  async getCertificates(
    userId: string,
    filters: CertificateFilterDto,
  ): Promise<{ items: Certificate[]; totalCount: number; hasNextPage: boolean }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['institution'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const queryBuilder = this.certificateRepository.createQueryBuilder('certificate')
      .leftJoinAndSelect('certificate.institution', 'institution')
      .leftJoinAndSelect('certificate.issuer', 'issuer');

    // Apply user-specific filters
    if (user.role === 'institution') {
      queryBuilder.where('certificate.institutionId = :institutionId', {
        institutionId: user.institutionId,
      });
    } else if (user.role === 'student') {
      queryBuilder.where('certificate.studentName ILIKE :studentName', {
        studentName: `%${user.firstName} ${user.lastName}%`,
      });
    }
    // Admin and super_admin can see all certificates

    // Apply filters
    if (filters.status) {
      queryBuilder.andWhere('certificate.status = :status', { status: filters.status });
    }

    if (filters.type) {
      queryBuilder.andWhere('certificate.type = :type', { type: filters.type });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(certificate.title ILIKE :search OR certificate.studentName ILIKE :search OR certificate.courseName ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    if (filters.institutionId) {
      queryBuilder.andWhere('certificate.institutionId = :institutionId', {
        institutionId: filters.institutionId,
      });
    }

    if (filters.startDate) {
      queryBuilder.andWhere('certificate.issueDate >= :startDate', {
        startDate: filters.startDate,
      });
    }

    if (filters.endDate) {
      queryBuilder.andWhere('certificate.issueDate <= :endDate', {
        endDate: filters.endDate,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder || 'DESC';
    queryBuilder.orderBy(`certificate.${sortBy}`, sortOrder);

    // Apply pagination
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 10, 100);
    const offset = (page - 1) * limit;

    queryBuilder.skip(offset).take(limit + 1); // Take one extra to check if there's a next page

    const certificates = await queryBuilder.getMany();
    const hasNextPage = certificates.length > limit;

    if (hasNextPage) {
      certificates.pop(); // Remove the extra item
    }

    const totalCount = await queryBuilder.getCount();

    return {
      items: certificates,
      totalCount,
      hasNextPage,
    };
  }

  async getCertificateById(id: string, userId: string): Promise<Certificate> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['institution'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const queryBuilder = this.certificateRepository.createQueryBuilder('certificate')
      .leftJoinAndSelect('certificate.institution', 'institution')
      .leftJoinAndSelect('certificate.issuer', 'issuer')
      .where('certificate.id = :id', { id });

    // Apply user-specific access control
    if (user.role === 'institution') {
      queryBuilder.andWhere('certificate.institutionId = :institutionId', {
        institutionId: user.institutionId,
      });
    } else if (user.role === 'student') {
      queryBuilder.andWhere('certificate.studentName ILIKE :studentName', {
        studentName: `%${user.firstName} ${user.lastName}%`,
      });
    }
    // Admin and super_admin can access any certificate

    const certificate = await queryBuilder.getOne();

    if (!certificate) {
      throw new NotFoundException('Certificate not found');
    }

    return certificate;
  }

  async verifyCertificate(hash: string): Promise<VerificationResult> {
    // Increment verification count
    const certificate = await this.certificateRepository.findOne({
      where: { documentHash: hash },
      relations: ['institution'],
    });

    if (!certificate) {
      return {
        isValid: false,
        certificate: null,
        blockchainProof: null,
        fraudAnalysis: null,
        verificationCount: 0,
        lastVerified: null,
        errorMessage: 'Certificate not found',
      };
    }

    // Update verification count and last verified timestamp
    certificate.verificationCount += 1;
    certificate.lastVerified = new Date();
    await this.certificateRepository.save(certificate);

    // Verify on blockchain
    const blockchainProof = await this.blockchainService.verifyCertificate(hash);

    // Check if certificate is revoked
    if (certificate.status === CertificateStatus.REVOKED) {
      return {
        isValid: false,
        certificate: {
          id: certificate.id,
          title: certificate.title,
          studentName: certificate.studentName,
          issueDate: certificate.issueDate,
          institution: {
            name: certificate.institution.name,
            domain: certificate.institution.domain,
          },
        },
        blockchainProof,
        fraudAnalysis: {
          riskScore: 1.0,
          riskLevel: 'critical',
          anomalies: ['Certificate has been revoked'],
        },
        verificationCount: certificate.verificationCount,
        lastVerified: certificate.lastVerified,
        errorMessage: 'Certificate has been revoked',
      };
    }

    // Check if certificate is expired
    if (certificate.expiryDate && certificate.expiryDate < new Date()) {
      return {
        isValid: false,
        certificate: {
          id: certificate.id,
          title: certificate.title,
          studentName: certificate.studentName,
          issueDate: certificate.issueDate,
          institution: {
            name: certificate.institution.name,
            domain: certificate.institution.domain,
          },
        },
        blockchainProof,
        fraudAnalysis: {
          riskScore: 0.8,
          riskLevel: 'high',
          anomalies: ['Certificate has expired'],
        },
        verificationCount: certificate.verificationCount,
        lastVerified: certificate.lastVerified,
        errorMessage: 'Certificate has expired',
      };
    }

    return {
      isValid: true,
      certificate: {
        id: certificate.id,
        title: certificate.title,
        studentName: certificate.studentName,
        issueDate: certificate.issueDate,
        institution: {
          name: certificate.institution.name,
          domain: certificate.institution.domain,
        },
      },
      blockchainProof,
      fraudAnalysis: {
        riskScore: 0.1,
        riskLevel: 'low',
        anomalies: [],
      },
      verificationCount: certificate.verificationCount,
      lastVerified: certificate.lastVerified,
    };
  }

  async revokeCertificate(id: string, reason: string, userId: string): Promise<Certificate> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['institution'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const certificate = await this.certificateRepository.findOne({
      where: { id },
      relations: ['institution', 'issuer'],
    });

    if (!certificate) {
      throw new NotFoundException('Certificate not found');
    }

    // Check permissions
    if (user.role === 'institution' && certificate.institutionId !== user.institutionId) {
      throw new ForbiddenException('You can only revoke certificates from your institution');
    }

    if (certificate.status === CertificateStatus.REVOKED) {
      throw new BadRequestException('Certificate is already revoked');
    }

    // Revoke on blockchain
    await this.blockchainService.revokeCertificate(
      certificate.documentHash,
      user.institution?.walletAddress || '',
    );

    // Update certificate status
    certificate.status = CertificateStatus.REVOKED;
    certificate.revokedAt = new Date();
    certificate.revocationReason = reason;
    certificate.revokedBy = userId;

    const updatedCertificate = await this.certificateRepository.save(certificate);

    // Send notification email
    try {
      await this.emailService.sendCertificateRevokedNotification(
        certificate.issuer.email,
        certificate.title,
        reason,
      );
    } catch (error) {
      console.warn('Failed to send certificate revoked email:', (error as Error).message);
    }

    return updatedCertificate;
  }

  async generateQRCode(id: string, userId: string): Promise<{ qrCodeImage: string; qrCodeData: string }> {
    const certificate = await this.getCertificateById(id, userId);

    const qrCodeData = certificate.verificationUrl || 
      `${this.configService.get<string>('FRONTEND_URL')}/verify/${certificate.documentHash}`;

    const qrCodeImage = await QRCode.toDataURL(qrCodeData, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      quality: 0.92,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
      width: 256,
    });

    return {
      qrCodeImage,
      qrCodeData,
    };
  }

  async getCertificateAnalytics(institutionId?: string): Promise<any> {
    const queryBuilder = this.certificateRepository.createQueryBuilder('certificate');

    if (institutionId) {
      queryBuilder.where('certificate.institutionId = :institutionId', { institutionId });
    }

    const [
      totalCertificates,
      issuedCertificates,
      revokedCertificates,
      expiredCertificates,
    ] = await Promise.all([
      queryBuilder.getCount(),
      queryBuilder.clone().andWhere('certificate.status = :status', { status: CertificateStatus.ISSUED }).getCount(),
      queryBuilder.clone().andWhere('certificate.status = :status', { status: CertificateStatus.REVOKED }).getCount(),
      queryBuilder.clone().andWhere('certificate.expiryDate < :now', { now: new Date() }).getCount(),
    ]);

    // Get certificates by type
    const certificatesByType = await this.certificateRepository
      .createQueryBuilder('certificate')
      .select('certificate.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .where(institutionId ? 'certificate.institutionId = :institutionId' : '1=1', { institutionId })
      .groupBy('certificate.type')
      .getRawMany();

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivity = await this.certificateRepository
      .createQueryBuilder('certificate')
      .select([
        'DATE(certificate.createdAt) as date',
        'COUNT(*) as count',
      ])
      .where('certificate.createdAt >= :date', { date: thirtyDaysAgo })
      .andWhere(institutionId ? 'certificate.institutionId = :institutionId' : '1=1', { institutionId })
      .groupBy('DATE(certificate.createdAt)')
      .orderBy('date', 'ASC')
      .getRawMany();

    return {
      totalCertificates,
      issuedCertificates,
      revokedCertificates,
      expiredCertificates,
      certificatesByType,
      recentActivity,
    };
  }

  async searchCertificates(query: string, limit: number = 10): Promise<Certificate[]> {
    return this.certificateRepository.find({
      where: [
        { title: Like(`%${query}%`) },
        { studentName: Like(`%${query}%`) },
        { courseName: Like(`%${query}%`) },
      ],
      relations: ['institution'],
      take: limit,
      order: { createdAt: 'DESC' },
    });
  }
}