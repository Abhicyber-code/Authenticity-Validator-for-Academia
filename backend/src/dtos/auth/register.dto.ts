import { IsEmail, IsString, MinLength, MaxLength, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../entities/user.entity';

export class RegisterDto {
  @ApiProperty({ description: 'User first name', example: 'John' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName: string;

  @ApiProperty({ description: 'User last name', example: 'Doe' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName: string;

  @ApiProperty({ description: 'User email address', example: 'john.doe@university.edu' })
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({ description: 'User password', example: 'securePassword123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @ApiProperty({ 
    description: 'User role', 
    enum: UserRole, 
    example: UserRole.INSTITUTION 
  })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiProperty({ 
    description: 'Institution ID (required for institution users)', 
    example: 'uuid-string',
    required: false 
  })
  @IsOptional()
  @IsUUID()
  institutionId?: string;
}