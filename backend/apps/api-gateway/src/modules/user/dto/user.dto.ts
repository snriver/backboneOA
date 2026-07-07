import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, MinLength, MaxLength, IsOptional,
  IsEmail, IsInt, IsIn, IsArray, Matches,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ description: 'Username' })
  @IsString() @IsNotEmpty() @MinLength(3) @MaxLength(64)
  @Matches(/^[a-zA-Z0-9_]+$/)
  username: string;

  @ApiPropertyOptional({ description: 'Password' })
  @IsString() @IsOptional() @MinLength(6) @MaxLength(64)
  password?: string;

  @ApiProperty({ description: 'Real name' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  realName: string;

  @ApiPropertyOptional({ description: 'Email' })
  @IsEmail() @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Phone' })
  @IsString() @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ description: 'Status', enum: [0, 1, 2] })
  @IsInt() @IsOptional() @IsIn([0, 1, 2])
  status?: number;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ description: 'Email' })
  @IsEmail() @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Phone' })
  @IsString() @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ description: 'Real name' })
  @IsString() @IsOptional() @MaxLength(64)
  realName?: string;

  @ApiPropertyOptional({ description: 'Password' })
  @IsString() @IsOptional() @MinLength(6) @MaxLength(64)
  password?: string;

  @ApiPropertyOptional({ description: 'Status' })
  @IsInt() @IsOptional() @IsIn([0, 1, 2])
  status?: number;
}

export class QueryUserDto {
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
}

export class AssignRolesDto {
  @ApiProperty({ description: 'Role IDs to assign' })
  @IsArray()
  @IsString({ each: true })
  roleIds: string[];
}
