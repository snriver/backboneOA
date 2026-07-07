import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, MaxLength, IsInt, IsIn, IsDateString,
} from 'class-validator';

export class CreateEmployeeDto {
  @ApiProperty({ description: 'Employee number' })
  @IsString() @IsNotEmpty() @MaxLength(32)
  employeeNo: string;

  @ApiProperty({ description: 'Real name' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  realName: string;

  @ApiPropertyOptional({ description: 'Gender (0=female, 1=male)' })
  @IsInt() @IsOptional() @IsIn([0, 1])
  gender?: number;

  @ApiPropertyOptional({ description: 'Birthday' })
  @IsDateString() @IsOptional()
  birthday?: string;

  @ApiPropertyOptional({ description: 'Email' })
  @IsString() @IsOptional() @MaxLength(128)
  email?: string;

  @ApiPropertyOptional({ description: 'Phone' })
  @IsString() @IsOptional() @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ description: 'ID card number' })
  @IsString() @IsOptional() @MaxLength(18)
  idCardNo?: string;

  @ApiPropertyOptional({ description: 'Hire date' })
  @IsDateString() @IsOptional()
  hireDate?: string;

  @ApiPropertyOptional({ description: 'Status (1=active, 2=probation, 3=resigned, 4=suspended)', default: 1 })
  @IsInt() @IsOptional() @IsIn([1, 2, 3, 4])
  status?: number;

  @ApiPropertyOptional({ description: 'Org ID' })
  @IsString() @IsOptional()
  orgId?: string;

  @ApiPropertyOptional({ description: 'Position ID' })
  @IsString() @IsOptional()
  positionId?: string;
}

export class UpdateEmployeeDto {
  @ApiPropertyOptional({ description: 'Employee number' })
  @IsString() @IsOptional() @MaxLength(32)
  employeeNo?: string;

  @ApiPropertyOptional({ description: 'Real name' })
  @IsString() @IsOptional() @MaxLength(64)
  realName?: string;

  @ApiPropertyOptional({ description: 'Gender' })
  @IsInt() @IsOptional() @IsIn([0, 1])
  gender?: number;

  @ApiPropertyOptional({ description: 'Birthday' })
  @IsDateString() @IsOptional()
  birthday?: string;

  @ApiPropertyOptional({ description: 'Email' })
  @IsString() @IsOptional() @MaxLength(128)
  email?: string;

  @ApiPropertyOptional({ description: 'Phone' })
  @IsString() @IsOptional() @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ description: 'Status' })
  @IsInt() @IsOptional() @IsIn([1, 2, 3, 4])
  status?: number;

  @ApiPropertyOptional({ description: 'Org ID' })
  @IsString() @IsOptional()
  orgId?: string;

  @ApiPropertyOptional({ description: 'Position ID' })
  @IsString() @IsOptional()
  positionId?: string;
}

export class QueryEmployeeDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  pageSize?: number;

  @ApiPropertyOptional({ description: 'Search keyword' })
  @IsString() @IsOptional()
  keyword?: string;

  @ApiPropertyOptional({ description: 'Filter by status' })
  @IsInt() @IsOptional()
  status?: number;

  @ApiPropertyOptional({ description: 'Filter by org' })
  @IsString() @IsOptional()
  orgId?: string;
}
