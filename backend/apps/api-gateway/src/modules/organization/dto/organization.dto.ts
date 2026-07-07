import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength, IsInt } from 'class-validator';

export class CreateOrgDto {
  @ApiProperty({ description: 'Org name' })
  @IsString() @IsNotEmpty() @MaxLength(128)
  name: string;

  @ApiPropertyOptional({ description: 'Org code' })
  @IsString() @IsOptional() @MaxLength(64)
  code?: string;

  @ApiPropertyOptional({ description: 'Parent org ID' })
  @IsString() @IsOptional()
  parentId?: string;

  @ApiPropertyOptional({ description: 'Manager (user) ID' })
  @IsString() @IsOptional()
  managerId?: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  @IsInt() @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ description: 'Description' })
  @IsString() @IsOptional() @MaxLength(512)
  description?: string;
}

export class UpdateOrgDto {
  @ApiPropertyOptional({ description: 'Org name' })
  @IsString() @IsOptional() @MaxLength(128)
  name?: string;

  @ApiPropertyOptional({ description: 'Org code' })
  @IsString() @IsOptional() @MaxLength(64)
  code?: string;

  @ApiPropertyOptional({ description: 'Parent org ID' })
  @IsString() @IsOptional()
  parentId?: string;

  @ApiPropertyOptional({ description: 'Manager ID' })
  @IsString() @IsOptional()
  managerId?: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  @IsInt() @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ description: 'Description' })
  @IsString() @IsOptional() @MaxLength(512)
  description?: string;
}
