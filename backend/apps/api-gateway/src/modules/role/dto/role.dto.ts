import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, MaxLength, IsInt, IsArray,
} from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ description: 'Role name' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  name: string;

  @ApiProperty({ description: 'Role code' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  code: string;

  @ApiPropertyOptional({ description: 'Description' })
  @IsString() @IsOptional() @MaxLength(256)
  description?: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  @IsInt() @IsOptional()
  sortOrder?: number;
}

export class UpdateRoleDto {
  @ApiPropertyOptional({ description: 'Role name' })
  @IsString() @IsOptional() @MaxLength(64)
  name?: string;

  @ApiPropertyOptional({ description: 'Description' })
  @IsString() @IsOptional() @MaxLength(256)
  description?: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  @IsInt() @IsOptional()
  sortOrder?: number;
}

export class QueryRoleDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  pageSize?: number;

  @ApiPropertyOptional({ description: 'Search keyword' })
  @IsString() @IsOptional()
  keyword?: string;
}

export class AssignPermissionsDto {
  @ApiProperty({ description: 'Permission IDs' })
  @IsArray()
  @IsString({ each: true })
  permissionIds: string[];
}
