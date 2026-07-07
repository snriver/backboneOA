import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class CreatePermissionDto {
  @ApiProperty({ description: 'Permission name' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  name: string;

  @ApiProperty({ description: 'Permission code (resource:action)', example: 'user:create' })
  @IsString() @IsNotEmpty() @MaxLength(128)
  code: string;

  @ApiProperty({ description: 'Resource name', example: 'user' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  resource: string;

  @ApiProperty({ description: 'Action', example: 'create' })
  @IsString() @IsNotEmpty() @MaxLength(32)
  action: string;

  @ApiPropertyOptional({ description: 'Description' })
  @IsString() @IsOptional() @MaxLength(256)
  description?: string;
}

export class UpdatePermissionDto {
  @ApiPropertyOptional({ description: 'Permission name' })
  @IsString() @IsOptional() @MaxLength(64)
  name?: string;

  @ApiPropertyOptional({ description: 'Description' })
  @IsString() @IsOptional() @MaxLength(256)
  description?: string;
}
