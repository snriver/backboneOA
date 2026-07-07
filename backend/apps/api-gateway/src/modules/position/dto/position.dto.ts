import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength, IsInt } from 'class-validator';

export class CreatePositionDto {
  @ApiProperty({ description: 'Position name', example: 'Senior Engineer' })
  @IsString() @IsNotEmpty() @MaxLength(128)
  name: string;

  @ApiPropertyOptional({ description: 'Position code', example: 'SEN_ENG' })
  @IsString() @IsOptional() @MaxLength(64)
  code?: string;

  @ApiPropertyOptional({ description: 'Sort order', default: 0 })
  @IsInt() @IsOptional()
  sortOrder?: number;
}

export class UpdatePositionDto {
  @ApiPropertyOptional({ description: 'Position name' })
  @IsString() @IsOptional() @MaxLength(128)
  name?: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  @IsInt() @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ description: 'Status (0=disabled, 1=active)' })
  @IsInt() @IsOptional()
  status?: number;
}
