import { IsString, IsEnum, IsOptional, IsDateString, IsUUID, IsNumber, IsObject, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CertificateType } from '../../entities/certificate.entity';

export class IssueCertificateDto {
  @ApiProperty({ description: 'Certificate title', example: 'Bachelor of Science in Computer Science' })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  title: string;

  @ApiProperty({ description: 'Certificate type', enum: CertificateType, example: CertificateType.DEGREE })
  @IsEnum(CertificateType)
  type: CertificateType;

  @ApiProperty({ description: 'Student name', example: 'Alice Smith' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  studentName: string;

  @ApiProperty({ description: 'Student ID', example: 'STU123456', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  studentId?: string;

  @ApiProperty({ description: 'Course name', example: 'Computer Science' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  courseName: string;

  @ApiProperty({ description: 'Course code', example: 'CS101', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  courseCode?: string;

  @ApiProperty({ description: 'Grade achieved', example: 'A', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  grade?: string;

  @ApiProperty({ description: 'CGPA', example: 8.5, required: false })
  @IsOptional()
  @IsNumber()
  cgpa?: number;

  @ApiProperty({ description: 'Issue date', example: '2024-05-15T00:00:00.000Z' })
  @IsDateString()
  issueDate: Date;

  @ApiProperty({ description: 'Completion date', example: '2024-05-10T00:00:00.000Z', required: false })
  @IsOptional()
  @IsDateString()
  completionDate?: Date;

  @ApiProperty({ description: 'Expiry date', example: '2029-05-15T00:00:00.000Z', required: false })
  @IsOptional()
  @IsDateString()
  expiryDate?: Date;

  @ApiProperty({ description: 'Additional metadata', example: { duration: '4 years', specialization: 'AI/ML' }, required: false })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}