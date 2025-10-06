import { IsOptional, IsEnum, IsString, IsDateString, IsUUID, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { CertificateStatus, CertificateType } from '../../entities/certificate.entity';

export class CertificateFilterDto {
  @ApiProperty({ description: 'Page number', example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiProperty({ description: 'Items per page', example: 10, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiProperty({ description: 'Filter by status', enum: CertificateStatus, required: false })
  @IsOptional()
  @IsEnum(CertificateStatus)
  status?: CertificateStatus;

  @ApiProperty({ description: 'Filter by type', enum: CertificateType, required: false })
  @IsOptional()
  @IsEnum(CertificateType)
  type?: CertificateType;

  @ApiProperty({ description: 'Search in title, student name, course name', example: 'Computer Science', required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ description: 'Filter by institution ID', example: 'uuid-string', required: false })
  @IsOptional()
  @IsUUID()
  institutionId?: string;

  @ApiProperty({ description: 'Start date for filtering', example: '2024-01-01T00:00:00.000Z', required: false })
  @IsOptional()
  @IsDateString()
  startDate?: Date;

  @ApiProperty({ description: 'End date for filtering', example: '2024-12-31T23:59:59.999Z', required: false })
  @IsOptional()
  @IsDateString()
  endDate?: Date;

  @ApiProperty({ description: 'Sort by field', example: 'createdAt', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiProperty({ description: 'Sort order', enum: ['ASC', 'DESC'], example: 'DESC', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'ASC' | 'DESC';
}