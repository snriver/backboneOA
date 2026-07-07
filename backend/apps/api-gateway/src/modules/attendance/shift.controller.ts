import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ShiftService } from './shift.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Attendance - Shifts')
@Controller('shifts')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class ShiftController {
  constructor(private readonly service: ShiftService) {}

  @Post() @Permissions('attendance:manage')
  @ApiOperation({ summary: 'Create shift' })
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get() @Permissions('attendance:read')
  @ApiOperation({ summary: 'List shifts' })
  findAll() { return this.service.findAll(); }

  @Get(':id') @Permissions('attendance:read')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Put(':id') @Permissions('attendance:manage')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Delete(':id') @HttpCode(HttpStatus.OK) @Permissions('attendance:manage')
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
