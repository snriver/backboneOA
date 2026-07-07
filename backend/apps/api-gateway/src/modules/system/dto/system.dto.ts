import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength, IsInt, IsJSON } from 'class-validator';

export class CreateDictDto {
  @ApiProperty({ description: 'Group code', example: 'gender' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  groupCode: string;

  @ApiProperty({ description: 'Group name', example: 'Gender' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  groupName: string;

  @ApiProperty({ description: 'Dict code', example: 'male' })
  @IsString() @IsNotEmpty() @MaxLength(64)
  dictCode: string;

  @ApiProperty({ description: 'Dict value', example: 'Male' })
  @IsString() @IsNotEmpty() @MaxLength(256)
  dictValue: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  @IsInt() @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ description: 'Extension JSON' })
  @IsOptional()
  extJson?: any;
}

export class UpdateDictDto {
  @ApiPropertyOptional({ description: 'Group name' })
  @IsString() @IsOptional() @MaxLength(64)
  groupName?: string;

  @ApiPropertyOptional({ description: 'Dict value' })
  @IsString() @IsOptional() @MaxLength(256)
  dictValue?: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  @IsInt() @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ description: 'Status' })
  @IsInt() @IsOptional()
  status?: number;
}
